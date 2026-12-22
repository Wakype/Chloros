import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Card, IconCircle, PageHeader, SectionHeader } from '@/components/ui';
import { CATEGORY_EMOJI, DiseaseArticle } from '@/constants/articles';
import { Palette, Space } from '@/constants/theme';

/** Full-screen sheet with one article; shared by the Penyakit catalogue and the Beranda carousel. */
export function ArticleDetailModal({
  article,
  onClose,
}: Readonly<{ article: DiseaseArticle | null; onClose: () => void }>) {
  return (
    <Modal
      visible={article !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {article && <ArticleDetail article={article} onClose={onClose} />}
    </Modal>
  );
}

function BulletRow({ text }: Readonly<{ text: string }>) {
  return (
    <View style={styles.row}>
      <View style={styles.dot} />
      <AppText variant="body" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

function StepRow({ text, index }: Readonly<{ text: string; index: number }>) {
  return (
    <View style={styles.row}>
      <View style={styles.step}>
        <AppText variant="label" color={Palette.ink}>
          {index + 1}
        </AppText>
      </View>
      <AppText variant="body" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

function ArticleDetail({
  article,
  onClose,
}: Readonly<{ article: DiseaseArticle; onClose: () => void }>) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
        <PageHeader onBack={onClose} backIcon="close" title="Artikel" subtitle={article.category} />

        <View style={styles.detailEmoji}>
          <IconCircle emoji={CATEGORY_EMOJI[article.category]} size={64} tone="onSurfaceMuted" />
        </View>
        <AppText variant="title">{article.title}</AppText>
        <AppText variant="caption" style={styles.byline}>
          Ditulis oleh {article.author} · {article.date}
        </AppText>

        <SectionHeader title="Ringkasan" />
        <Card>
          <AppText variant="body">{article.excerpt}</AppText>
        </Card>

        <SectionHeader title="Gejala" />
        <Card style={styles.listCard}>
          {article.symptoms.map((symptom, idx) => (
            <BulletRow key={idx} text={symptom} />
          ))}
        </Card>

        <SectionHeader title="Penyebab" />
        <Card>
          <AppText variant="body">{article.causes}</AppText>
        </Card>

        <SectionHeader title="Penanganan" />
        <Card style={styles.listCard}>
          {article.treatments.map((step, idx) => (
            <StepRow key={idx} text={step} index={idx} />
          ))}
        </Card>

        <SectionHeader title="Pencegahan" />
        <Card tone="muted" style={styles.listCard}>
          <BulletRow text={article.prevention} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  flex: {
    flex: 1,
  },
  detailContent: {
    padding: Space.screen,
    paddingBottom: 48,
  },
  byline: {
    marginTop: Space.sm,
  },
  listCard: {
    gap: Space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    backgroundColor: Palette.ink,
  },
  step: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailEmoji: {
    marginBottom: Space.lg,
  },
});
