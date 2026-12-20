import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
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
  IconCircle,
  ListGroup,
  ListRow,
  PageHeader,
  SectionHeader,
} from "@/components/ui";
import { Font, Palette, Radius, Space, TabBarClearance } from "@/constants/theme";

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

/** Real plant glyph per category, shared by the filter chips, rows and detail. */
const CATEGORY_EMOJI: Record<string, string> = {
  Semua: "🌿",
  Padi: "🌾",
  Jagung: "🌽",
  Cabai: "🌶️",
  Sayuran: "🥬",
};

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
            {CATEGORIES.map((cat) => (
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
/* Detail                                                               */
/* ------------------------------------------------------------------ */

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
      <ScrollView
        contentContainerStyle={styles.detailContent}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          onBack={onClose}
          backIcon="close"
          title="Artikel"
          subtitle={article.category}
        />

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
  content: {
    paddingHorizontal: Space.screen,
    paddingBottom: TabBarClearance,
  },
  flex: {
    flex: 1,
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

  /* Detail */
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
    flexDirection: "row",
    alignItems: "flex-start",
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
    alignItems: "center",
    justifyContent: "center",
  },
  detailEmoji: {
    marginBottom: Space.lg,
  },
});
