import { useMemo } from 'react'
import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { Budget, Transaction } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { BarRow, ListRow } from '@/ui/Rows'
import { space } from '@/theme'

export default function FinanceScreen() {
  const transactions = useQuery({
    queryKey: ['finance', 'transactions'],
    queryFn: ({ signal }) => api.get<Transaction[]>('/v1/finance/transactions', signal),
  })

  const budget = useQuery({
    queryKey: ['finance', 'budget'],
    queryFn: ({ signal }) => api.get<Budget[]>('/v1/finance/budget', signal),
  })

  const spend = useMemo(() => byCategory(transactions.data ?? []), [transactions.data])
  const total = spend.reduce((sum, row) => sum + row.amount, 0)
  const limit = (budget.data ?? []).reduce((sum, b) => sum + b.limit, 0)

  return (
    <Screen>
      <ScreenHeader
        title="Finance"
        subtitle="This month"
        action={{ icon: 'plus', label: 'Add a transaction', onPress: () => {} }}
      />

      <QueryBoundary
        data={transactions.data}
        isLoading={transactions.isLoading}
        error={transactions.error}
        refetch={() => void transactions.refetch()}
        empty={{
          title: 'No transactions yet',
          body: 'Record what you spend and Hagid can tell you which categories are about to run past their budget, before the month ends rather than after.',
        }}
      >
        {(rows) => (
          <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
            <Card highlight={limit > 0 && total > limit * 0.85}>
              <Meta>Spent this month</Meta>
              <Heading>
                {money(total)}
                {limit > 0 ? ` of ${money(limit)}` : ''}
              </Heading>
              {limit > 0 ? (
                <Body>
                  {total > limit
                    ? `You are ${money(total - limit)} past the budget with the month still running.`
                    : `${money(limit - total)} left across every category.`}
                </Body>
              ) : (
                <Body>
                  No budget set yet, so this is a total rather than a judgement.
                </Body>
              )}
            </Card>

            {spend.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel>By category</SectionLabel>
                {spend.map((row) => {
                  const cap = (budget.data ?? []).find(
                    (b) => b.category === row.category,
                  )?.limit
                  return (
                    <BarRow
                      key={row.category}
                      label={row.category}
                      value={money(row.amount)}
                      fraction={
                        cap
                          ? row.amount / cap
                          : row.amount / Math.max(1, spend[0]!.amount)
                      }
                      accent={!!cap && row.amount > cap * 0.9}
                    />
                  )
                })}
              </View>
            ) : null}

            <View style={{ gap: space.md }}>
              <SectionLabel>Recent</SectionLabel>
              {rows.slice(0, 8).map((t) => (
                <ListRow
                  key={t.id}
                  title={t.description || t.category}
                  subtitle={`${t.category} · ${t.date.slice(0, 10)}`}
                  value={`${t.type === 'EXPENSE' ? '−' : '+'}${money(t.amount)}`}
                />
              ))}
            </View>
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

/* ------------------------------------------------------------------ Helpers */

function byCategory(transactions: Transaction[]): { category: string; amount: number }[] {
  const totals = new Map<string, number>()

  for (const t of transactions) {
    if (t.type !== 'EXPENSE') continue
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount)
  }

  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

/** No currency symbol is assumed: the API stores an amount, not a currency. */
function money(amount: number): string {
  return amount.toLocaleString(undefined, { maximumFractionDigits: 0 })
}
