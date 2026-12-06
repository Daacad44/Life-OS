import { useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import { useMutation } from '@tanstack/react-query'
import type { SearchResponse } from '@life-os/shared'

import { ApiError, api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { ListRow } from '@/ui/Rows'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'

export default function SearchScreen() {
  const [query, setQuery] = useState('')

  const search = useMutation({
    // The AI route searches by meaning rather than by keyword, which is the
    // reason to have search at all when everything is already in one app.
    mutationFn: (q: string) => api.post<SearchResponse>('/v1/ai/search', { q }),
  })

  const results = search.data?.results ?? []

  return (
    <Screen>
      <ScreenHeader title="Search" subtitle="Across everything, by meaning" />

      <View style={styles.field}>
        <Icon name="home" size={16} />
        <TextInput
          accessibilityLabel="Search everything"
          value={query}
          onChangeText={setQuery}
          placeholder="What are you looking for?"
          placeholderTextColor={colors.textFaint}
          style={styles.input}
          returnKeyType="search"
          onSubmitEditing={() => query.trim() && search.mutate(query.trim())}
          autoCapitalize="none"
        />
      </View>

      <View style={{ gap: space.md, paddingTop: space.lg, paddingBottom: space.xxl }}>
        {search.isPending ? <Meta>Searching…</Meta> : null}

        {search.error ? (
          <Body>
            {search.error instanceof ApiError
              ? search.error.message
              : 'Search could not run just now.'}
          </Body>
        ) : null}

        {search.data?.answer ? (
          <Card highlight>
            <Heading>Short answer</Heading>
            <Body>{search.data.answer}</Body>
          </Card>
        ) : null}

        {results.length > 0 ? (
          <>
            <SectionLabel>{results.length} results</SectionLabel>
            {results.map((item) => (
              <ListRow
                key={`${item.type}-${item.id}`}
                title={item.title}
                subtitle={`${item.type.toLowerCase()} · ${item.snippet}`}
              />
            ))}
          </>
        ) : null}

        {!search.isPending && search.isSuccess && results.length === 0 ? (
          <Body>
            Nothing matched. Try describing what it was about rather than the words it
            used — this search looks for meaning.
          </Body>
        ) : null}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
  },
  input: {
    flex: 1,
    minHeight: 48,
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    color: colors.text,
  },
})
