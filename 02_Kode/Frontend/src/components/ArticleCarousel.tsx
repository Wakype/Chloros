import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { AppText, PressableScale } from '@/components/ui';
import { CATEGORY_EMOJI, DiseaseArticle } from '@/constants/articles';
import { Font, Palette, Radius, Space } from '@/constants/theme';

const AUTOPLAY_MS = 4500;
/** Pause after the user drags, so autoplay never fights a finger. */
const RESUME_AFTER_DRAG_MS = 6000;
const CARD_HEIGHT = 196;
const GAP = Space.md;
/** How much of the next card peeks in from the right edge. */
const PEEK = 36;

const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);

interface ArticleCarouselProps {
  articles: DiseaseArticle[];
  onOpenArticle: (article: DiseaseArticle) => void;
  /** Autoplay only runs while true (e.g. the tab is visible and no sheet is open). */
  active: boolean;
}

/**
 * Full-bleed horizontal carousel of article cards that snaps per card and advances on
 * its own. Autoplay pauses while dragged, while inactive, and when Reduce Motion is on.
 */
export function ArticleCarousel({ articles, onOpenArticle, active }: Readonly<ArticleCarouselProps>) {
  const { width: screenWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const [pausedUntil, setPausedUntil] = useState(0);

  const cardWidth = Math.round(screenWidth - Space.screen * 2 - PEEK);
  const interval = cardWidth + GAP;
  const count = articles.length;

  const goTo = useCallback(
    (next: number, animated = true) => {
      scrollRef.current?.scrollTo({ x: next * interval, animated });
      setIndex(next);
    },
    [interval],
  );

  useEffect(() => {
    if (!active || reducedMotion || count < 2) return;
    const wait = Math.max(AUTOPLAY_MS, pausedUntil - Date.now());
    const id = setTimeout(() => goTo((index + 1) % count), wait);
    return () => clearTimeout(id);
  }, [active, reducedMotion, count, index, pausedUntil, goTo]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / interval);
    setIndex(Math.max(0, Math.min(count - 1, next)));
  };

  return (
    <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={interval}
        snapToAlignment="start"
        disableIntervalMomentum
        onScrollBeginDrag={() => setPausedUntil(Date.now() + RESUME_AFTER_DRAG_MS)}
        onMomentumScrollEnd={onScrollEnd}
        // Web has no momentum events; settle the index on every scroll instead.
        onScroll={process.env.EXPO_OS === 'web' ? onScrollEnd : undefined}
        scrollEventThrottle={100}
        style={styles.scroller}
        contentContainerStyle={[
          styles.track,
          // so the last card can still snap to the left edge like the others
          { paddingRight: screenWidth - Space.screen - cardWidth },
        ]}
        accessibilityLabel="Artikel pilihan"
      >
        {articles.map((article, i) => (
          <ArticleCard
            key={article.id}
            article={article}
            width={cardWidth}
            onPress={() => onOpenArticle(article)}
            position={`${i + 1} dari ${count}`}
          />
        ))}
      </ScrollView>

      {count > 1 ? (
        <View style={styles.dots} importantForAccessibility="no-hide-descendants">
          {articles.map((article, i) => (
            <Animated.View
              key={article.id}
              style={[
                styles.dot,
                { transitionProperty: ['width', 'backgroundColor'], transitionDuration: 260, transitionTimingFunction: EASE_OUT_CSS },
                i === index ? styles.dotActive : null,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function ArticleCard({
  article,
  width,
  onPress,
  position,
}: Readonly<{ article: DiseaseArticle; width: number; onPress: () => void; position: string }>) {
  const [imageFailed, setImageFailed] = useState(false);
  const emoji = CATEGORY_EMOJI[article.category];

  return (
    <PressableScale
      onPress={onPress}
      style={[styles.card, { width }]}
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${article.category}, ${article.readTime}. Artikel ${position}`}
    >
      {imageFailed ? (
        <View style={styles.fallback}>
          <Text style={styles.fallbackEmoji} allowFontScaling={false}>
            {emoji}
          </Text>
        </View>
      ) : (
        <Image
          source={{ uri: article.imageUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          onError={() => setImageFailed(true)}
        />
      )}

      {/* darken the lower half so white text always reads */}
      <LinearGradient
        colors={['rgba(18,21,18,0)', 'rgba(18,21,18,0.78)']}
        locations={[0.25, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.badge}>
        <Text style={styles.badgeEmoji} allowFontScaling={false}>
          {emoji}
        </Text>
        <AppText style={styles.badgeText} color={Palette.ink}>
          {article.category}
        </AppText>
      </View>

      <View style={styles.cardBody}>
        <AppText style={styles.cardTitle} color={Palette.white} numberOfLines={2}>
          {article.title}
        </AppText>
        <AppText style={styles.cardMeta} color="rgba(255,255,255,0.75)" numberOfLines={1}>
          {article.tag} · {article.readTime}
        </AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  scroller: {
    marginHorizontal: -Space.screen,
  },
  track: {
    gap: GAP,
    paddingLeft: Space.screen,
  },
  card: {
    height: CARD_HEIGHT,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Palette.surfaceMuted,
    justifyContent: 'space-between',
  },
  fallback: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Palette.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 48,
  },
  fallbackEmoji: {
    fontSize: 56,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    margin: Space.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  badgeEmoji: {
    fontSize: 12,
  },
  badgeText: {
    fontFamily: Font.semibold,
    fontSize: 12,
  },
  cardBody: {
    padding: Space.lg,
    gap: 4,
  },
  cardTitle: {
    fontFamily: Font.semibold,
    fontSize: 17,
    lineHeight: 22,
  },
  cardMeta: {
    fontFamily: Font.medium,
    fontSize: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: Space.md,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(18,21,18,0.16)',
  },
  dotActive: {
    width: 20,
    backgroundColor: Palette.ink,
  },
});
