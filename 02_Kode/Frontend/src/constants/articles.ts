/**
 * Disease guide articles shown in the Penyakit catalogue and the Beranda carousel.
 * Pure data (no react-native imports).
 */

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

export const ARTICLES: DiseaseArticle[] = [
  {
    id: "art-1",
    title:
      "Mengenal Jamur Blast Padi (Pyricularia oryzae) & Cara Pengendaliannya",
    category: "Padi",
    tag: "Fungi Patogen",
    readTime: "4 min baca",
    author: "Tim Agronomi Chloros",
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
    author: "Klinik Tani Chloros",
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
    author: "Klinik Tani Chloros",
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

export const ARTICLE_CATEGORIES = ["Semua", "Padi", "Jagung", "Cabai", "Sayuran"];

/** Real plant glyph per category, shared by the filter chips, rows and detail. */
export const CATEGORY_EMOJI: Record<string, string> = {
  Semua: "🌿",
  Padi: "🌾",
  Jagung: "🌽",
  Cabai: "🌶️",
  Sayuran: "🥬",
};
