import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode, useState } from "react";
import { Modal, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppText,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  LeafMark,
  PressableScale,
  ScreenHeader,
  SectionTitle,
} from "@/components/ui";
import type { IoniconName } from "@/components/ui";
import {
  Font,
  Palette,
  Radius,
  Shadow,
  Space,
  TabBarClearance,
} from "@/constants/theme";
import { toneColors } from "@/utils/uiStatus";

export interface DiseaseArticle {
  id: string;
  title: string;
  category: "Padi" | "Jagung" | "Cabai" | "Sayuran";
  tag: string;
  readTime: string;
  author: string;
  date: string;
  imageUri: string;
  excerpt: string;
  symptoms: string[];
  causes: string;
  treatments: string[];
  prevention: string;
}

const ARTICLES_DATA: DiseaseArticle[] = [
  {
    id: "art-1",
    title:
      "Mengenal Jamur Blast Padi (Pyricularia oryzae) & Cara Pengendaliannya",
    category: "Padi",
    tag: "Fungi Patogen",
    readTime: "4 min baca",
    author: "Tim Agronomi DaunSehat",
    date: "28 Sep 2026",
    imageUri:
      "https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=600&auto=format&fit=crop&q=80",
    excerpt:
      "Penyakit blast merupakan salah satu ancaman terbesar pada tanaman padi. Kenali gejala bercak belah ketupat kelabu dan langkah penanganan terpadu.",
    symptoms: [
      "Bercak berbentuk belah ketupat dengan bagian tengah berwarna abu-abu/putih kotor.",
      "Tepi bercak berwarna cokelat kemerahan atau kuning.",
      "Pada infeksi parah, bercak saling menyatu hingga daun mengering dan mati (gosong).",
      "Dapat menyerang tangkai malai (busuk leher) yang menyebabkan bulir padi hampa.",
    ],
    causes:
      "Dipicu oleh spora jamur Pyricularia oryzae yang menyebar melalui angin dan percikan air. Berkembang sangat pesat pada kelembapan relatif di atas 90%, embun pagi tebal, dan pemupukan urea (nitrogen) yang berlebihan.",
    treatments: [
      "Semprotkan fungisida sistemik berbahan aktif trisiklazol, isoprotiolan, atau azoksistrobin saat gejala awal muncul.",
      "Keringkan sawah secara berkala (irigasi berselang/intermittent) untuk menurunkan kelembapan kanopi.",
      "Hindari penggunaan pupuk nitrogen dosis tinggi, imbangi dengan pupuk kalium (KCl) dan silika untuk memperkuat dinding sel daun.",
    ],
    prevention:
      "Gunakan benih bersertifikat tahan blast seperti varietas Inpari 32 atau Inpari 42, serta lakukan perlakuan benih (seed treatment) sebelum disemai.",
  },
  {
    id: "art-2",
    title: "Hawar Daun Bakteri (Kresek): Gejala, Penyebaran, dan Solusi Tuntas",
    category: "Padi",
    tag: "Bakteri Daun",
    readTime: "5 min baca",
    author: "Dr. Ir. Suryanto, M.P.",
    date: "25 Sep 2026",
    imageUri:
      "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&auto=format&fit=crop&q=80",
    excerpt:
      "Hawar Daun Bakteri (HDB) atau kresek menimbulkan garis kuning basah memanjang dari tepi daun. Simak panduan pencegahan sedini mungkin.",
    symptoms: [
      "Garis basah berwarna hijau keabu-abuan pada tepi daun, kemudian menguning lalu memutih.",
      "Bercak meluas sepanjang tepi helai daun menuju ke pelepah.",
      "Pada pagi hari, sering terlihat eksudat bakteri berupa butiran embun kekuningan di ujung daun.",
    ],
    causes:
      "Disebabkan oleh bakteri Xanthomonas oryzae pv. oryzae. Bakteri masuk lewat luka mekanis akibat gesekan daun saat angin kencang atau lubang alami hidatoda.",
    treatments: [
      "Aplikasi bakterisida tembaga hidroksida atau tembaga oksiklorida saat serangan baru mencapai 5-10%.",
      "Kurangi ketinggian genangan air di petakan sawah (cukup macak-macak).",
      "Jangan memotong pucuk bibit saat pindah tanam karena membuka celah infeksi bakteri.",
    ],
    prevention:
      "Atur jarak tanam menggunakan sistem Jajar Legowo 2:1 atau 4:1 agar sirkulasi udara lancar dan sinar matahari masuk optimal.",
  },
  {
    id: "art-3",
    title:
      "Waspada Karat Daun (Common Rust) pada Tanaman Jagung di Musim Hujan",
    category: "Jagung",
    tag: "Penyakit Daun Jagung",
    readTime: "3 min baca",
    author: "Pakar Proteksi Tanaman",
    date: "22 Sep 2026",
    imageUri:
      "https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600&auto=format&fit=crop&q=80",
    excerpt:
      "Pustul kemerahan seperti serbuk karat pada daun jagung dapat menurunkan proses fotosintesis hingga 40%. Berikut tips pengendaliannya.",
    symptoms: [
      "Pustul kecil memanjang berwarna cokelat keemasan atau merah karat pada kedua permukaan daun.",
      "Bila diusap dengan jari, meninggalkan bekas serbuk kemerahan (spora jamur).",
      "Daun yang terinfeksi berat akan menguning lebih cepat dan mengering sebelum waktu panen.",
    ],
    causes:
      "Jamur Puccinia sorghi yang spora urediniospora-nya terbawa hembusan angin. Rentan terjadi pada suhu sejuk 16–23°C dan kelembapan udara tinggi.",
    treatments: [
      "Semprotkan fungisida berbahan aktif difenokonazol, propikonazol, atau mankozeb pada fase vegetatif akhir.",
      "Pangkas daun-daun bagian bawah yang sudah tertutup karat parah dan musnahkan.",
    ],
    prevention:
      "Tanam varietas jagung hibrida yang memiliki toleransi tinggi terhadap karat daun dan lakukan rotasi tanaman dengan kacang-kacangan.",
  },
  {
    id: "art-4",
    title: "Strategi Ampuh Mengatasi Antraknosa (Patek) pada Tanaman Cabai",
    category: "Cabai",
    tag: "Hortikultura Cabai",
    readTime: "4 min baca",
    author: "Klinik Tani DaunSehat",
    date: "19 Sep 2026",
    imageUri:
      "https://images.unsplash.com/photo-1592417817098-8f3d69103a49?w=600&auto=format&fit=crop&q=80",
    excerpt:
      "Patek tidak hanya merusak buah cabai tapi juga berawal dari bercak daun kecil. Ketahui siklus hidup Colletotrichum dan penanganannya.",
    symptoms: [
      "Bercak cokelat melingkar konsentris pada helai daun dengan cincin hitam di tengahnya.",
      "Pada buah, timbul bercak melekuk basah yang mengering keras menyerupai koreng hitam.",
      "Daun dan buah rontok sebelum matang sempurna.",
    ],
    causes:
      "Jamur Colletotrichum capsici dan Colletotrichum gloeosporioides yang aktif saat musim hujan dengan drainase tanah buruk.",
    treatments: [
      "Petik dan bakar daun serta buah cabai yang terinfeksi agar tidak menulari tanaman lain.",
      "Gunakan fungisida kontak berbahan aktif klorotalonil atau mankozeb diselingi fungisida sistemik azoksistrobin.",
    ],
    prevention:
      "Gunakan mulsa plastik perak untuk menjaga kelembapan bedengan dan mencegah percikan tanah ke daun.",
  },
  {
    id: "art-5",
    title: "Bercak Daun Cercospora (Mata Kodok) pada Tanaman Sayuran",
    category: "Sayuran",
    tag: "Bercak Daun",
    readTime: "3 min baca",
    author: "Klinik Tani DaunSehat",
    date: "15 Sep 2026",
    imageUri:
      "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=600&auto=format&fit=crop&q=80",
    excerpt:
      "Bercak bulat kelabu dengan tepi cokelat tua menyerupai mata kodok sering menyerang terung, tomat, dan bayam.",
    symptoms: [
      "Bercak bulat kecil dengan bagian tengah berwarna abu-abu terang dan pinggirannya cokelat gelap.",
      "Daun berlubang pada titik tengah bercak (efek peluru kelereng).",
    ],
    causes:
      "Jamur Cercospora sp. yang hidup pada sisa tanaman inang dan spora-nya menyebar saat penyiraman dari atas daun (overhead watering).",
    treatments: [
      "Penyemprotan fungisida propineb atau azoksistrobin.",
      "Ubah metode siram menggunakan tetes (drip) langsung ke perakaran tanpa membasahi tajuk daun.",
    ],
    prevention:
      "Pembersihan gulma inang di sekitar bedengan dan perlakuan sterilisasi media semai.",
  },
];

const CATEGORIES = ["Semua", "Padi", "Jagung", "Cabai", "Sayuran"];

type Category = DiseaseArticle["category"];

interface CategoryStyle {
  fg: string;
  bg: string;
  icon: IoniconName;
}

/** Icon tile tint + glyph per plant category (presentation only). */
const CATEGORY_STYLE: Record<Category, CategoryStyle> = {
  Padi: { fg: Palette.green, bg: Palette.greenSoft, icon: "leaf" },
  Jagung: { ...pickTone("warning"), icon: "sunny" },
  Cabai: { ...pickTone("danger"), icon: "flame" },
  Sayuran: { ...pickTone("healthy"), icon: "nutrition" },
};

function pickTone(tone: "healthy" | "danger" | "warning") {
  const c = toneColors(tone);
  return { fg: c.fg, bg: c.bg };
}

const CHIP_ICONS: Record<string, IoniconName> = {
  Semua: "apps-outline",
  Padi: "leaf-outline",
  Jagung: "sunny-outline",
  Cabai: "flame-outline",
  Sayuran: "nutrition-outline",
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Staggered entrance builders, created once at module scope. */
const ENTER = Array.from({ length: 9 }, (_, i) =>
  FadeInDown.duration(300).delay(i * 50).easing(EASE_OUT),
);
/** Only the first few list cards get an entrance animation. */
const ANIMATED_CARDS = 4;

export function PenyakitScreen() {
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeArticle, setActiveArticle] = useState<DiseaseArticle | null>(
    null,
  );

  const filteredArticles = ARTICLES_DATA.filter((article) => {
    const matchesCategory =
      selectedCategory === "Semua" || article.category === selectedCategory;
    const matchesSearch =
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.tag.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const featuredArticle = ARTICLES_DATA[0];
  const showFeatured =
    selectedCategory === "Semua" && searchQuery.trim() === "";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand row + pengaturan */}
        <Animated.View entering={ENTER[0]} style={styles.brandRow}>
          <View style={styles.brand}>
            <View style={styles.brandTile}>
              <LeafMark size={22} color={Palette.lime} showVeins={false} />
            </View>
            <View>
              <AppText variant="heading">DaunSehat</AppText>
              <AppText variant="caption">Deteksi Penyakit Tanaman</AppText>
            </View>
          </View>
          <IconButton
            icon="settings-outline"
            onPress={() => router.push("/settings")}
            accessibilityLabel="Pengaturan Aplikasi"
          />
        </Animated.View>

        <Animated.View entering={ENTER[1]}>
          <ScreenHeader
            eyebrow="Ensiklopedia"
            title="Katalog Penyakit"
            subtitle="Pelajari gejala, penyebab, dan solusi penanganan penyakit daun tanaman."
          />
        </Animated.View>

        {/* Pencarian */}
        <Animated.View entering={ENTER[2]} style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color={Palette.muted} />
          <TextInput
            placeholder="Cari penyakit, gejala, obat..."
            placeholderTextColor={Palette.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Cari artikel penyakit"
          />
          {searchQuery.length > 0 && (
            <PressableScale
              onPress={() => setSearchQuery("")}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
              style={styles.clearButton}
            >
              <Ionicons name="close" size={15} color={Palette.inkSoft} />
            </PressableScale>
          )}
        </Animated.View>

        {/* Filter kategori */}
        <Animated.View entering={ENTER[3]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroller}
            contentContainerStyle={styles.chipRow}
          >
            {CATEGORIES.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                icon={CHIP_ICONS[cat]}
                active={selectedCategory === cat}
                onPress={() => setSelectedCategory(cat)}
              />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Artikel unggulan */}
        {showFeatured && (
          <Animated.View entering={ENTER[4]}>
            <FeaturedCard
              article={featuredArticle}
              onPress={() => setActiveArticle(featuredArticle)}
            />
          </Animated.View>
        )}

        {/* Daftar artikel */}
        <Animated.View entering={ENTER[showFeatured ? 5 : 4]}>
          <SectionTitle title="Artikel Terbaru" />
          <AppText variant="caption" style={styles.countLine}>
            {filteredArticles.length} panduan tersedia
          </AppText>
        </Animated.View>

        {filteredArticles.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Artikel tidak ditemukan"
            body="Coba kata kunci lain atau pilih kategori tanaman yang berbeda."
            actions={
              <Button
                label="Reset pencarian"
                icon="refresh"
                variant="outline"
                onPress={() => {
                  setSearchQuery("");
                  setSelectedCategory("Semua");
                }}
              />
            }
          />
        ) : (
          <View style={styles.list}>
            {filteredArticles.map((article, i) =>
              i < ANIMATED_CARDS ? (
                <Animated.View
                  key={article.id}
                  entering={ENTER[Math.min(i + 5, ENTER.length - 1)]}
                >
                  <ArticleCard
                    article={article}
                    onPress={() => setActiveArticle(article)}
                  />
                </Animated.View>
              ) : (
                <ArticleCard
                  key={article.id}
                  article={article}
                  onPress={() => setActiveArticle(article)}
                />
              ),
            )}
          </View>
        )}
      </ScrollView>

      {/* Detail artikel */}
      <Modal
        visible={activeArticle !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActiveArticle(null)}
      >
        {activeArticle && (
          <ArticleDetail
            article={activeArticle}
            onClose={() => setActiveArticle(null)}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/* Helper components                                                    */
/* ------------------------------------------------------------------ */

function CategoryTile({
  category,
  size = 48,
}: Readonly<{ category: Category; size?: number }>) {
  const s = CATEGORY_STYLE[category];
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: s.bg,
        },
      ]}
    >
      <Ionicons name={s.icon} size={size * 0.46} color={s.fg} />
    </View>
  );
}

function CategoryBadge({ category }: Readonly<{ category: Category }>) {
  const s = CATEGORY_STYLE[category];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <AppText style={styles.badgeText} color={s.fg}>
        {category}
      </AppText>
    </View>
  );
}

function FeaturedCard({
  article,
  onPress,
}: Readonly<{ article: DiseaseArticle; onPress: () => void }>) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Artikel unggulan: ${article.title}`}
      style={styles.featuredWrap}
    >
      <Card tone="forest" style={styles.featured}>
        {/* Dekorasi organik */}
        <View style={styles.ringLarge} />
        <View style={styles.ringSmall} />
        <LeafMark
          size={110}
          color="rgba(184, 224, 74, 0.16)"
          veinColor="rgba(18, 61, 42, 0.5)"
          style={styles.featuredLeaf}
        />

        <View style={styles.featuredTop}>
          <View style={styles.featuredPill}>
            <Ionicons name="star" size={11} color={Palette.forestDeep} />
            <AppText style={styles.featuredPillText} color={Palette.forestDeep}>
              Pilihan
            </AppText>
          </View>
          <AppText variant="caption" color="rgba(255,255,255,0.7)">
            {article.category} · {article.readTime}
          </AppText>
        </View>

        <AppText
          variant="title"
          color={Palette.white}
          numberOfLines={3}
          style={styles.featuredTitle}
        >
          {article.title}
        </AppText>
        <AppText
          variant="body"
          color="rgba(255,255,255,0.78)"
          numberOfLines={2}
        >
          {article.excerpt}
        </AppText>

        <View style={styles.featuredFooter}>
          <AppText
            variant="caption"
            color="rgba(255,255,255,0.6)"
            numberOfLines={1}
            style={styles.flex}
          >
            {article.author}
          </AppText>
          <View style={styles.readMore}>
            <AppText style={styles.readMoreText} color={Palette.forestDeep}>
              Baca Panduan
            </AppText>
            <Ionicons
              name="arrow-forward"
              size={14}
              color={Palette.forestDeep}
            />
          </View>
        </View>
      </Card>
    </PressableScale>
  );
}

function ArticleCard({
  article,
  onPress,
}: Readonly<{ article: DiseaseArticle; onPress: () => void }>) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${article.category}, ${article.readTime}`}
    >
      <Card style={styles.articleCard}>
        <CategoryTile category={article.category} />
        <View style={styles.articleBody}>
          <View style={styles.metaRow}>
            <CategoryBadge category={article.category} />
            <AppText variant="caption" numberOfLines={1} style={styles.flex}>
              {article.tag} · {article.readTime}
            </AppText>
          </View>
          <AppText variant="heading" numberOfLines={2}>
            {article.title}
          </AppText>
          <AppText variant="body" numberOfLines={2} style={styles.excerpt}>
            {article.excerpt}
          </AppText>
          <View style={styles.articleFooter}>
            <AppText variant="caption">{article.date}</AppText>
            <View style={styles.readLink}>
              <AppText style={styles.readLinkText} color={Palette.green}>
                Baca selengkapnya
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={Palette.green} />
            </View>
          </View>
        </View>
      </Card>
    </PressableScale>
  );
}

function DetailSection({
  label,
  icon,
  children,
}: Readonly<{ label: string; icon: IoniconName; children: ReactNode }>) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={14} color={Palette.green} />
        <AppText variant="label" color={Palette.green}>
          {label}
        </AppText>
      </View>
      {children}
    </View>
  );
}

function BulletRow({
  text,
  dotColor,
}: Readonly<{ text: string; dotColor: string }>) {
  return (
    <View style={styles.bulletRow}>
      <View style={[styles.bulletDot, { backgroundColor: dotColor }]} />
      <AppText variant="body" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

function StepRow({ text, index }: Readonly<{ text: string; index: number }>) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.stepBadge}>
        <AppText style={styles.stepText} color={Palette.green}>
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
  const s = CATEGORY_STYLE[article.category];
  return (
    <SafeAreaView style={styles.modalSafeArea}>
      <View style={styles.modalHeader}>
        <IconButton
          icon="close"
          onPress={onClose}
          accessibilityLabel="Tutup artikel"
        />
        <AppText variant="bodyStrong" accessibilityRole="header">
          Artikel Penyakit
        </AppText>
        <View style={styles.modalHeaderSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.modalScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero ilustrasi (tanpa gambar jaringan) */}
        <View style={[styles.hero, { backgroundColor: s.bg }]}>
          <View style={[styles.heroRing, { borderColor: s.fg }]} />
          <LeafMark
            size={150}
            color="rgba(255,255,255,0.55)"
            veinColor={s.bg}
            style={styles.heroLeaf}
          />
          <View style={styles.heroIcon}>
            <Ionicons name={s.icon} size={34} color={s.fg} />
          </View>
          <View style={styles.heroTag}>
            <AppText style={styles.badgeText} color={s.fg}>
              {article.tag}
            </AppText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <CategoryBadge category={article.category} />
          <AppText variant="caption">
            {article.date} · {article.readTime}
          </AppText>
        </View>

        <AppText variant="title" style={styles.modalTitle}>
          {article.title}
        </AppText>
        <View style={styles.authorRow}>
          <View style={styles.authorAvatar}>
            <Ionicons name="person" size={13} color={Palette.green} />
          </View>
          <AppText variant="caption" style={styles.flex}>
            Ditulis oleh {article.author}
          </AppText>
        </View>

        <DetailSection label="Ringkasan" icon="document-text-outline">
          <AppText variant="body">{article.excerpt}</AppText>
        </DetailSection>

        <DetailSection label="Gejala khas pada daun" icon="eye-outline">
          <Card style={styles.listCard}>
            {article.symptoms.map((symptom, idx) => (
              <BulletRow key={idx} text={symptom} dotColor={Palette.lime} />
            ))}
          </Card>
        </DetailSection>

        <DetailSection label="Penyebab & pemicu" icon="bug-outline">
          <AppText variant="body">{article.causes}</AppText>
        </DetailSection>

        <DetailSection label="Penanganan" icon="medkit-outline">
          <Card style={styles.listCard}>
            {article.treatments.map((step, idx) => (
              <StepRow key={idx} text={step} index={idx} />
            ))}
          </Card>
        </DetailSection>

        <DetailSection label="Pencegahan" icon="shield-checkmark-outline">
          <View style={styles.prevention}>
            <View style={styles.preventionIcon}>
              <Ionicons
                name="shield-checkmark"
                size={20}
                color={Palette.lime}
              />
            </View>
            <AppText variant="bodyStrong" style={styles.flex}>
              {article.prevention}
            </AppText>
          </View>
        </DetailSection>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  scrollContent: {
    paddingHorizontal: Space.xl,
    paddingTop: Space.md,
    paddingBottom: TabBarClearance,
  },
  flex: {
    flex: 1,
  },

  /* Brand row */
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Space.lg,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
  },
  brandTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: Palette.forest,
    alignItems: "center",
    justifyContent: "center",
  },

  /* Search */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    paddingLeft: 18,
    paddingRight: 8,
    borderRadius: Radius.pill,
    backgroundColor: Palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Palette.line,
    ...Shadow.card,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontFamily: Font.medium,
    fontSize: 14.5,
    color: Palette.ink,
  },
  clearButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },

  /* Chips */
  chipScroller: {
    marginHorizontal: -Space.xl,
    marginTop: Space.lg,
    marginBottom: Space.xl,
  },
  chipRow: {
    gap: Space.sm,
    paddingHorizontal: Space.xl,
  },

  /* Featured */
  featuredWrap: {
    marginBottom: Space.xxl,
  },
  featured: {
    overflow: "hidden",
    padding: Space.xl,
    borderRadius: Radius.xl,
  },
  ringLarge: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 1,
    borderColor: "rgba(184, 224, 74, 0.14)",
    top: -110,
    right: -80,
  },
  ringSmall: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: "rgba(184, 224, 74, 0.2)",
    top: -60,
    right: -30,
  },
  featuredLeaf: {
    position: "absolute",
    right: -14,
    top: 10,
  },
  featuredTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    marginBottom: Space.md,
  },
  featuredPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Palette.lime,
  },
  featuredPillText: {
    fontFamily: Font.bold,
    fontSize: 11.5,
  },
  featuredTitle: {
    marginBottom: 6,
    paddingRight: Space.xl,
  },
  featuredFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    marginTop: Space.lg,
  },
  readMore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Palette.lime,
  },
  readMoreText: {
    fontFamily: Font.bold,
    fontSize: 13,
  },

  /* List */
  countLine: {
    marginTop: -6,
    marginBottom: Space.md,
  },
  list: {
    gap: Space.md,
  },
  articleCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  tile: {
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
  articleBody: {
    flex: 1,
    gap: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  badgeText: {
    fontFamily: Font.bold,
    fontSize: 11,
  },
  excerpt: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  articleFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  readLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  readLinkText: {
    fontFamily: Font.bold,
    fontSize: 12.5,
  },

  /* Modal */
  modalSafeArea: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Space.xl,
    paddingVertical: Space.md,
  },
  modalHeaderSpacer: {
    width: 44,
  },
  modalScrollContent: {
    paddingHorizontal: Space.xl,
    paddingBottom: 48,
  },
  hero: {
    height: 170,
    borderRadius: Radius.xl,
    borderCurve: "continuous",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Space.xl,
  },
  heroRing: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1,
    opacity: 0.18,
    left: -60,
    bottom: -120,
  },
  heroLeaf: {
    position: "absolute",
    right: -20,
    top: -24,
  },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderCurve: "continuous",
    backgroundColor: Palette.surface,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.card,
  },
  heroTag: {
    position: "absolute",
    left: Space.lg,
    bottom: Space.lg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
  modalTitle: {
    marginTop: Space.md,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    marginTop: Space.md,
    paddingBottom: Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.line,
  },
  authorAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Palette.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    marginTop: Space.xl,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: Space.sm,
  },
  listCard: {
    gap: Space.md,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Space.md,
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
    borderWidth: 1.5,
    borderColor: Palette.green,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Palette.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -1,
  },
  stepText: {
    fontFamily: Font.bold,
    fontSize: 12,
  },
  prevention: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.lg,
    borderCurve: "continuous",
    backgroundColor: Palette.greenSoft,
  },
  preventionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: Palette.forest,
    alignItems: "center",
    justifyContent: "center",
  },
});
