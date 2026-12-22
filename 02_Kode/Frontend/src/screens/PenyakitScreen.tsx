import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, StyleSheet, TextInput } from "react-native";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { ArticleDetailModal } from "@/components/ArticleDetail";
import {
  AppText,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  PageHeader,
  SectionHeader,
} from "@/components/ui";
import {
  ARTICLE_CATEGORIES,
  ARTICLES,
  CATEGORY_EMOJI,
  DiseaseArticle,
} from "@/constants/articles";
import { Font, Palette, Radius, Space, TabBarClearance } from "@/constants/theme";

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Staggered entrance for the top-level sections, created once at module scope. */
const ENTER = [0, 1, 2, 3, 4].map((i) =>
  FadeInDown.duration(320).delay(i * 60).easing(EASE_OUT),
);

export function PenyakitScreen() {
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeArticle, setActiveArticle] = useState<DiseaseArticle | null>(
    null,
  );

  const filteredArticles = ARTICLES.filter((article) => {
    const matchesCategory =
      selectedCategory === "Semua" || article.category === selectedCategory;
    const matchesSearch =
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.tag.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const featuredArticle = ARTICLES[0];
  const showFeatured =
    selectedCategory === "Semua" && searchQuery.trim() === "";

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("Semua");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={ENTER[0]}>
          <PageHeader title="Katalog" subtitle="Penyakit tanaman" />
        </Animated.View>

        {/* Pencarian */}
        <Animated.View entering={ENTER[1]} style={styles.search}>
          <Ionicons name="search-outline" size={20} color={Palette.muted} />
          <TextInput
            placeholder="Cari penyakit, gejala, obat..."
            placeholderTextColor={Palette.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Cari artikel penyakit"
          />
          {searchQuery.length > 0 ? (
            <IconButton
              icon="close"
              tone="muted"
              size={28}
              onPress={() => setSearchQuery("")}
              accessibilityLabel="Hapus pencarian"
            />
          ) : null}
        </Animated.View>

        {/* Filter kategori */}
        <Animated.View entering={ENTER[2]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroller}
            contentContainerStyle={styles.chipRow}
          >
            {ARTICLE_CATEGORIES.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                emoji={CATEGORY_EMOJI[cat]}
                active={selectedCategory === cat}
                onPress={() => setSelectedCategory(cat)}
              />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Artikel pilihan */}
        {showFeatured ? (
          <Animated.View entering={ENTER[3]}>
            <Card style={styles.featured}>
              <AppText variant="label">
                {CATEGORY_EMOJI[featuredArticle.category]} Pilihan · {featuredArticle.category} ·{" "}
                {featuredArticle.readTime}
              </AppText>
              <AppText
                variant="title"
                numberOfLines={3}
                style={styles.featuredTitle}
              >
                {featuredArticle.title}
              </AppText>
              <AppText variant="body" numberOfLines={2}>
                {featuredArticle.excerpt}
              </AppText>
              <Button
                label="Baca panduan"
                icon="arrow-forward"
                onPress={() => setActiveArticle(featuredArticle)}
                accessibilityLabel={`Baca panduan: ${featuredArticle.title}`}
                style={styles.featuredAction}
              />
            </Card>
          </Animated.View>
        ) : null}

        {/* Daftar artikel */}
        <Animated.View entering={ENTER[showFeatured ? 4 : 3]}>
          <SectionHeader
            title="Artikel"
            meta={`${filteredArticles.length} panduan`}
          />
          {filteredArticles.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title="Tidak ditemukan"
              body="Coba kata kunci lain atau pilih kategori tanaman yang berbeda."
              actions={
                <Button
                  label="Reset pencarian"
                  icon="refresh"
                  variant="secondary"
                  onPress={resetFilters}
                />
              }
            />
          ) : (
            <ListGroup dividerInset={68}>
              {filteredArticles.map((article) => (
                <ListRow
                  key={article.id}
                  emoji={CATEGORY_EMOJI[article.category]}
                  title={article.title}
                  titleLines={2}
                  subtitle={`${article.category} · ${article.readTime}`}
                  onPress={() => setActiveArticle(article)}
                  accessibilityLabel={`${article.title}. ${article.category}, ${article.readTime}`}
                />
              ))}
            </ListGroup>
          )}
        </Animated.View>
      </ScrollView>

      {/* Detail artikel */}
      <ArticleDetailModal
        article={activeArticle}
        onClose={() => setActiveArticle(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  content: {
    paddingHorizontal: Space.screen,
    paddingBottom: TabBarClearance,
  },

  /* Search */
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 52,
    paddingLeft: 18,
    paddingRight: 12,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontFamily: Font.regular,
    fontSize: 15,
    color: Palette.ink,
  },

  /* Chips — bleed to the screen edges */
  chipScroller: {
    marginHorizontal: -Space.screen,
    marginTop: Space.md,
  },
  chipRow: {
    gap: Space.sm,
    paddingHorizontal: Space.screen,
  },

  /* Featured */
  featured: {
    marginTop: Space.lg,
    padding: Space.xl,
    borderRadius: Radius.xl,
  },
  featuredTitle: {
    marginTop: 6,
    marginBottom: 6,
  },
  featuredAction: {
    alignSelf: "flex-start",
    marginTop: Space.xl,
  },
});
