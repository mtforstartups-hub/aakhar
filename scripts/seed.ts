import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPayload } from "payload";
import config from "../payload.config";
import { estimateReadingTime } from "../lib/utils";

/** Converts plain Markdown-style Bhojpuri prose/verse into valid Lexical Editor JSON */
function textToLexical(input: string, isPoetry = false) {
  const blocks = input.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  const children = blocks.map((block) => {
    if (!isPoetry && block.startsWith("## ")) {
      return {
        type: "heading",
        tag: "h2",
        format: "",
        indent: 0,
        version: 1,
        direction: "ltr",
        children: [
          {
            type: "text",
            text: block.replace(/^##\s+/, ""),
            format: 0,
            style: "",
            mode: "normal",
            detail: 0,
            version: 1,
          },
        ],
      };
    }

    if (!isPoetry && block.startsWith("> ")) {
      const cleaned = block
        .split("\n")
        .map((l) => l.replace(/^>\s?/, ""))
        .join(" ");
      return {
        type: "quote",
        format: "",
        indent: 0,
        version: 1,
        direction: "ltr",
        children: [
          {
            type: "text",
            text: cleaned,
            format: 0,
            style: "",
            mode: "normal",
            detail: 0,
            version: 1,
          },
        ],
      };
    }

    const lines = block.split("\n");
    const inlineChildren: Array<Record<string, unknown>> = [];
    lines.forEach((line, idx) => {
      inlineChildren.push({
        type: "text",
        text: line.replace(/\*\*/g, "").replace(/\*/g, ""),
        format: 0,
        style: "",
        mode: "normal",
        detail: 0,
        version: 1,
      });
      if (idx < lines.length - 1) {
        inlineChildren.push({ type: "linebreak", version: 1 });
      }
    });

    return {
      type: "paragraph",
      format: "",
      indent: 0,
      version: 1,
      direction: "ltr",
      textFormat: 0,
      textStyle: "",
      children: inlineChildren,
    };
  });

  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      version: 1,
      direction: "ltr",
      children,
    },
  };
}

async function seed() {
  console.log("🌱 Seeding Aakhar Bhojpuri into Payload CMS (SQLite)...");
  const payload = await getPayload({ config });

  // 1. Users (Admin + Demo Reader)
  const adminRes = await payload.find({
    collection: "users",
    where: { email: { equals: "admin@aakhar.local" } },
    limit: 1,
    overrideAccess: true,
  });
  if (adminRes.docs.length === 0) {
    await payload.create({
      collection: "users",
      data: {
        name: "आखर संपादक (Admin)",
        email: "admin@aakhar.local",
        password: "AakharAdmin@2026",
        role: "admin",
      },
      overrideAccess: true,
    });
    console.log("  ✓ Admin user created: admin@aakhar.local / AakharAdmin@2026");
  }

  const readerRes = await payload.find({
    collection: "users",
    where: { email: { equals: "reader@aakhar.local" } },
    limit: 1,
    overrideAccess: true,
  });
  if (readerRes.docs.length === 0) {
    await payload.create({
      collection: "users",
      data: {
        name: "भोजपुरी पाठक (Demo Reader)",
        email: "reader@aakhar.local",
        password: "Reader@2026",
        role: "reader",
      },
      overrideAccess: true,
    });
    console.log("  ✓ Demo reader created: reader@aakhar.local / Reader@2026");
  }

  // 2. Categories
  const categoryData = [
    {
      slug: "aapan-baat",
      name: "आपन बात",
      nameEn: "Editorial",
      section: "blog" as const,
      description: "संपादकीय विचार आ आखर चौपाल से भोजपुरी समाज पर सीधी बात।",
      sortOrder: 1,
    },
    {
      slug: "samachar",
      name: "ताजा समाचार",
      nameEn: "Cultural News",
      section: "news" as const,
      description: "भोजपुरी भाषा आंदोलन, साहित्यिक आयोजन आ क्षेत्रीय सांस्कृतिक हलचल।",
      sortOrder: 2,
    },
    {
      slug: "kavita-ghazal",
      name: "कविता आ ग़ज़ल",
      nameEn: "Poetry & Ghazals",
      section: "literature" as const,
      description: "भोजपुरी के समकालीन कविता, गीत, दोहा आ ग़ज़ल के संग्रह।",
      sortOrder: 3,
    },
    {
      slug: "loksahitya",
      name: "लोकसाहित्य",
      nameEn: "Folk Literature",
      section: "literature" as const,
      description: "निर्गुण, जँतसार, सोहर, बिरहा आ पारंपरिक भोजपुरी लोकगीत।",
      sortOrder: 4,
    },
    {
      slug: "katha-kahani",
      name: "कथा-कहानी",
      nameEn: "Stories & Columns",
      section: "literature" as const,
      description: "मौलिक भोजपुरी कहानी, लघु कथा आ नियमित स्तंभ बतकूचन।",
      sortOrder: 5,
    },
    {
      slug: "chintan",
      name: "चिंतन आ बत-कही",
      nameEn: "Essays & Blogs",
      section: "blog" as const,
      description: "भाषा, संस्कृति, सिनेमा, समाज आ साहित्य पर गहन विमर्श।",
      sortOrder: 6,
    },
    {
      slug: "dharohar",
      name: "धरोहर",
      nameEn: "Heritage & Archive",
      section: "heritage" as const,
      description: "दुर्लभ पांडुलिपि, पुरानी पत्रिका आ भोजपुरी इतिहास के अनमोल दस्तावेज।",
      sortOrder: 7,
    },
  ];

  const catIds = new Map<string, number | string>();
  for (const cat of categoryData) {
    const found = await payload.find({
      collection: "categories",
      where: { slug: { equals: cat.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) {
      catIds.set(cat.slug, found.docs[0].id);
    } else {
      const created = await payload.create({
        collection: "categories",
        data: cat,
        overrideAccess: true,
      });
      catIds.set(cat.slug, created.id);
    }
  }
  console.log("  ✓ Categories ready");

  // 3. Authors
  const authorData = [
    {
      slug: "aakhar-parivar",
      name: "आखर परिवार",
      nameEn: "Aakhar Editorial Collective",
      location: "पंजवार, सिवान (बिहार)",
      bio: "आखर भोजपुरी के संपादन मंडल आ सहयोगी परिवार, जे भोजपुरी भाषा, साहित्य आ संस्कृति के संरक्षण आ संवर्धन में निरंतर सक्रिय बा।",
      avatarUrl: "/brand/aakhar-emblem.jpg",
      isEditorialBoard: true,
    },
    {
      slug: "nabin-kumar",
      name: "नबीन कुमार",
      nameEn: "Nabin Kumar",
      location: "दुबई / बिहार",
      bio: "आखर भोजपुरी के संपादक मंडल सदस्य, चिंतक आ फिल्म समीक्षक। भोजपुरी भाषा आ समाज के वैश्विक सरोकार पर नियमित लेखन।",
      isEditorialBoard: true,
    },
    {
      slug: "tang-inayatpuri",
      name: "तंग इनायतपुरी (सुनील कुमार तंग)",
      nameEn: "Tang Inayatpuri",
      location: "इनायतपुर, बिहार",
      bio: "भोजपुरी के लोकप्रिय शायर आ ग़ज़लकार। इनकर ग़ज़ल में गाँव के माटी, मानवीय रिश्ता आ समाज के यथार्थ के गहरा संवेदना मिलेला।",
      isEditorialBoard: false,
    },
    {
      slug: "nurain-ansari",
      name: "नूरैन अंसारी",
      nameEn: "Nurain Ansari",
      location: "पूर्वांचल / बिहार",
      bio: "संवेदनशील भोजपुरी कवि आ ग़ज़लकार। आखर ई-पत्रिका में नियमित रूप से प्रकाशित आ मंच पर लोकप्रिय रचनाकार।",
      isEditorialBoard: false,
    },
    {
      slug: "umesh-chaube-ashk",
      name: "उमेश चौबे \"अश्क\"",
      nameEn: "Umesh Chaube Ashk",
      location: "कटेया, गोपालगंज (बिहार)",
      bio: "गोपालगंज के प्रसिद्ध लोककवि आ निर्गुण गायक। जीवन के नश्वरता, प्रेम आ भक्ति के सहज भोजपुरी भाषा में अभिव्यक्ति।",
      isEditorialBoard: false,
    },
    {
      slug: "saurabh-pandey",
      name: "सौरभ पाण्डेय",
      nameEn: "Saurabh Pandey",
      location: "प्रयागराज / बक्सर",
      bio: "आखर के प्रसिद्ध नियमित स्तंभ 'बतकूचन' के लेखक। प्रवासी भोजपुरिया समाज आ आम आदमी के रोजमर्रा के संघर्ष के बेजोड़ चित्रण।",
      isEditorialBoard: false,
    },
    {
      slug: "sanjay-singh",
      name: "संजय सिंह",
      nameEn: "Sanjay Singh",
      location: "सिवान, बिहार",
      bio: "आखर भोजपुरी के प्रकाशन आ संपादन मंडल के प्रमुख सदस्य।",
      isEditorialBoard: true,
    },
    {
      slug: "devendra-nath-tiwari",
      name: "देवेंद्र नाथ तिवारी",
      nameEn: "Devendra Nath Tiwari",
      location: "वर्धा, महाराष्ट्र",
      bio: "आखर संपादन मंडल सदस्य आ भोजपुरी लोकसंस्कृति (जँतसार, लोकगीत) के गंभीर शोधकर्ता।",
      isEditorialBoard: true,
    },
  ];

  const authorIds = new Map<string, number | string>();
  for (const author of authorData) {
    const found = await payload.find({
      collection: "authors",
      where: { slug: { equals: author.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) {
      authorIds.set(author.slug, found.docs[0].id);
    } else {
      const created = await payload.create({
        collection: "authors",
        data: author,
        overrideAccess: true,
      });
      authorIds.set(author.slug, created.id);
    }
  }
  console.log("  ✓ Authors ready");

  // 4. Authentic Bhojpuri Posts
  const postData = [
    {
      slug: "kahe-purabiya-aur-bihari-bhojpuri-hamani-sabhake-mahtari",
      title: "कहे पुरबिया अउर बिहारी — भोजपुरी हमनी सभके महतारी",
      subtitle: "मातृभाषा के सम्मान खातिर स्कूल आ समाज के एकजुट पहल",
      excerpt:
        "पूर्वांचल आ बिहार के कोना-कोना में विद्यार्थी, लेखक आ आम नागरिक भोजपुरी के संवैधानिक मान्यता आ सम्मान खातिर आपन आवाज बुलंद कइले बाड़न।",
      body: `पूर्वांचल आ बिहार के सांस्कृतिक पहचान के आधार हमनी के माई भाखा भोजपुरी हऽ। जब नयका पीढ़ी अपना हाथ में तख्ती ले के "कहे पुरबिया अउर बिहारी, भोजपुरी हमनी सभके महतारी" के नारा लगावेला, तब ई खाली एगो रैली ना होला, बल्कि अपना जड़ आ अस्मिता के बचवले राखे के सामूहिक संकल्प होला।

## मातृभाषा में शिक्षा आ सम्मान के जरूरत

दुनिया भर के शिक्षाविद आ भाषा वैज्ञानिक एह बात प एकमत बाड़न कि बच्चा के प्रारंभिक सोच, संवेदना आ रचनात्मकता सबसे पहिले ओकर मातृभाषा में ही पल्लवित होला। भोजपुरी करोड़ों लोगन के रोजमर्रा के जीवन, गीत, लोककथा आ संस्कृति के भाषा बा।

> जे समाज अपना माई भाखा से दूर होखेला, उ धीरे-धीरे अपना पुरखा के अनुभव, लोकज्ञान आ सांस्कृतिक आत्मविश्वास भी खो देवेला।

## आखर के अभियान

आखर भोजपुरी लगातार ऑनलाइन पत्रिका, साहित्यिक गोष्ठी, गाँव-गाँव जागरूकता रैली आ लोकसाहित्य के डिजिटलीकरण के माध्यम से एह चेतना के घर-घर पहुँचावे के काम कर रहल बा। रउआ सभ से निहोरा बा कि अपना घर, परिवार आ लिखवाई में भोजपुरी के बेझिझक इस्तेमाल करीं।`,
      format: "news" as const,
      coverImageUrl: "/uploads/seed/bhojpuri-rally.jpg",
      categorySlug: "samachar",
      authorSlug: "aakhar-parivar",
      isFeatured: true,
      isBreaking: true,
      publishedAt: "2026-12-20T09:00:00.000Z",
    },
    {
      slug: "bhojpuri-hamar-matribhasha-kaithi-devanagari",
      title: "भोजपुरी हमार मातृभाषा हऽ! — कैथी से देवनागरी ले माई भाखा के गौरवशाली यात्रा",
      subtitle: "कागज, पोथी आ डिजिटल युग में भोजपुरी लिपि के विरासत",
      excerpt:
        "शताब्दियन से पुरबिया समाज के दस्तावेज, खतियान, चिट्ठी-पत्री आ लोकसाहित्य कैथी लिपि में सहेजल गइल रहे। आज देवनागरी के साथे एह विरासत के चीन्हल जरूरी बा।",
      body: `"भोजपुरी हमार माई भाषा ह" — जब ई वाक्य पारंपरिक कैथी लिपि आ आज के देवनागरी लिपि में एक साथे सोझा आवेला, त आँख के सोझा सदियन के भोजपुरिया इतिहास जीवंत हो उठेला।

## कैथी: आम आदमी के लिपि

इतिहासकारन के मानना बा कि कैथी लिपि भोजपुरी आ समूचा उत्तरी भारत में प्रशासन, व्यापार, निजी चिट्ठी-पत्री आ साहित्य के प्रमुख माध्यम रहल। गाँव के पुराने जमीन-जायदाद के कागज आ पोथी में आजो कैथी के सुंदर अक्षर मिल जालन।

## आज के चुनौती आ डिजिटल भविष्य

आज जब भोजपुरी मुख्य रूप से देवनागरी में लिखल-पढ़ल जा रहल बा, तब हमनी के दुनो जिम्मेदारी बा — पहिलका कि शुद्ध आ मानक भोजपुरी लेखन के बढ़ावा दीं, आ दोसरका कि अपना पुरान लिपि, कहाउत, मुहावरा आ लोकगीत के डिजिटल अभिलेखागार में सुरक्षित राखीं।`,
      format: "article" as const,
      coverImageUrl: "/uploads/seed/kaithi-matribhasha.jpg",
      categorySlug: "dharohar",
      authorSlug: "aakhar-parivar",
      isFeatured: true,
      isBreaking: false,
      publishedAt: "2026-12-18T10:30:00.000Z",
    },
    {
      slug: "aapan-baat-bhojpuri-sangeet-dasa-disha",
      title: "आपन बात: भोजपुरी संगीत के दशा, दिशा आ विरासत",
      subtitle: "आखर ई-पत्रिका (वर्ष 3, अंक 2) के संपादकीय",
      excerpt:
        "भोजपुरिया समाज के मन-मिजाज में संगीत बसेला। महेंदर मिसिर आ भिखारी ठाकुर के ओह पवित्र परंपरा से आज के बाजारवाद ले के गहन पड़ताल।",
      body: `भोजपुरिया समाज के मन-मिजाज में संगीत बसेला। जीवन के हर पक्ष में संगीत के जबरदस्त दखल देखे के मिलेला। अपना सांस्कृतिक नायकन के साथे भोजपुरिया मानस जवना स्तर तक जुड़ेला, ओकर दोसर उदाहरण शायदे मिली। एकरा बावजूद समाज के एह विरासत पर संकट मँडरा रहल बा।

भोजपुरी संगीत त गंगा जी के निर्मल, कलकल धार रहे। एह पवित्र धार में नहइले बिना कवनो संस्कार पूरा ना मानल जाव। कृषि प्रधान भोजपुरिया समाज हाड़तोड़ परिश्रम करत घरी भी आनंद में रहे।

## महेंदर मिसिर आ भिखारी ठाकुर के राह

जब भी भोजपुरी संगीत के बात आवेला, दू गो नाम जेहन में उतरेला — महेंदर मिसिर आ भिखारी ठाकुर। बिरहिन, प्रेयसी, किसान, गृहिणी, हास्य चरित्र, दार्शनिक आ खल चरित्रन के अद्भुत विविधता देखे के मिलेला एह लोग के रचनावली में।

वर्तमान दौर में संगीत में फइलल अश्लीलता आ फुहड़पन के करारा जवाब देबे खातिर हमनी के एही द्वय के शरण में जाये के पड़ी। निमन लिखवैया, निमन गवैया आ निमन बढ़वैया आगे आवस — बदलाव लउके लागी।`,
      format: "article" as const,
      coverImageUrl: "/uploads/seed/folk-aakhar-banner.jpg",
      categorySlug: "aapan-baat",
      authorSlug: "aakhar-parivar",
      isFeatured: true,
      isBreaking: false,
      publishedAt: "2026-12-16T08:00:00.000Z",
    },
    {
      slug: "ubuntu-ham-bani-kahe-ki-hamani-ke-bani-ja",
      title: "उबुंतू: \"हम बानी काहें कि हमनी के बानी जा\"",
      subtitle: "भोजपुरी भाषा, समाज आ सामूहिकता के दर्शन",
      excerpt:
        "जुलू शब्द 'उबुंतू' के शाब्दिक माने इंसानियत होला। असहुँ भोजपुरी में 'मैं' के ना, बल्कि 'हम' के प्रयोग होला — ईहे हमनी के भाषा के सबसे बड़ा ताकत बा।",
      body: `जुलू शब्द उबुंतू (Ubuntu) के शाब्दिक माने इंसानियत होला — I am because we are। भोजपुरी में एकरा के कहल जाई:

> हम बानी काहें कि हमनी के बानी जा

ध्यान दिहीं — भोजपुरी भाषा खातिर भोजपुरिया लोग जरूरी बा। भोजपुरिया लोग बा त भोजपुरी बडुवै। Bhojpuri is there because there are Bhojpurias.

असहुँ भोजपुरी भाषा के मूल संस्कार में व्यक्तिगत अहंकार ('मैं') के जगह सामूहिक अपनत्व ('हम') के प्रयोग होला।`,
      format: "article" as const,
      coverImageUrl: "/uploads/seed/ubuntu-nabin-kumar.jpg",
      cardImageUrl: "/uploads/seed/ubuntu-nabin-kumar.jpg",
      categorySlug: "chintan",
      authorSlug: "nabin-kumar",
      isFeatured: true,
      isBreaking: false,
      publishedAt: "2026-12-15T11:00:00.000Z",
    },
    {
      slug: "toot-gail-ghazal-tang-inayatpuri",
      title: "टूट गइल",
      subtitle: "भोजपुरी ग़ज़ल — तंग इनायतपुरी (सुनील कुमार तंग)",
      excerpt: "इनका-उनका बीच के नाता टूट गइल, धरम-करम विश्वास बुझाता टूट गइल।",
      body: `इनका - उनका बीच के नाता टूट गइल
धरम - करम विश्वास बुझाता टूट गइल ।।

आस के शीशा चनकल बा शायद कतहूँ
केहू के चितकार सुनाता, टूट गइल ।।

दुनिया झूठा, लोग खेलौना माटी के
उहे खेलौना हाय बिधाता, टूट गइल ।।

कौन भरोसा बा बाजार के सउदा पर
पइसा पर ईमान बिकाता टूट गइल ।।

रिश्ता - नाता के डोरी सझुराएब का
अब कहवाँ कतहूँ अझुराता, टूट गइल ।।

ओखर में मूड़ी, मोहाबरा के बूझी
ओखर, मूसर, सिललट, जाता टूट गइल ।

छीना - झपटी मे शायद ई टूटल बा
दोसरा से औकात छिनाता टूट गइल ।।

जिनगी के ई घाम इनायतपुरी जी,
नेह - छोह के ओहि में छाता टूट गइल ।।`,
      format: "poetry" as const,
      coverImageUrl: "/uploads/seed/ghazal-tang-inayatpuri.jpg",
      cardImageUrl: "/uploads/seed/ghazal-tang-inayatpuri.jpg",
      categorySlug: "kavita-ghazal",
      authorSlug: "tang-inayatpuri",
      isFeatured: true,
      isBreaking: false,
      publishedAt: "2026-12-14T15:00:00.000Z",
    },
    {
      slug: "budhapa-ke-jingi-nurain-ansari",
      title: "बुढ़ापा के जिनगी....",
      subtitle: "मार्मिक भोजपुरी ग़ज़ल — नूरैन अंसारी",
      excerpt: "लौर बहत बा अंखिया से बरसात के तरह, हम जियत बानी जिनगी मुसमात के तरह।",
      body: `लौर बहत बा अंखिया से बरसात के तरह.
हम जियत बानी जिनगी मुसमात के तरह.

भरल बा घर कहे के, अपने ही सब लोग से,
बाकिर छटाईल बानी हम कुजात के तरह.

जब से उठ गईल हमरा भरोसा के अरथी,
बसाये लगनी अरुआईल दाल-भात के तरह

कईनी जिनगी भर हम जेकरा खातिर तपस्या,
उहे फेक दिहलस सब्जी से तेजपात के तरह

'नूरैन' अब लउके न कुछु बानी सुरजे के घर में,
जिनगी हो गईल मय अन्हहरिया रात के तरह !`,
      format: "poetry" as const,
      coverImageUrl: "/uploads/seed/ghazal-nurain-ansari.jpg",
      cardImageUrl: "/uploads/seed/ghazal-nurain-ansari.jpg",
      categorySlug: "kavita-ghazal",
      authorSlug: "nurain-ansari",
      isFeatured: true,
      isBreaking: false,
      publishedAt: "2026-12-13T17:00:00.000Z",
    },
    {
      slug: "jingi-samajhi-la-babu-kanche-ke-khilauna",
      title: "जिनगी समझि लऽ बाबू काँचे के खिलौना",
      subtitle: "भोजपुरी निर्गुण — उमेश चौबे \"अश्क\"",
      excerpt: "माटी के बस रही पलंगरी राखी के बिछौना, जिनगी समझि लऽ बाबू काँचे के खिलौना।",
      body: `माटी के बस रही पलंगरी राखी के बिछौना
जिनगी समझि लऽ बाबू काँचे के खिलौना ।
माटी के बस रही पलंगरी राख के बिछौना
जिनगी समझि लऽ बाबू काँचे के खेलौना ।

कब ले बाटे कब ई टूटी नाही समझ में आई
खेलत, कूदत बचपन बीती नाही अबे बुझाई
सोना चिरई माटी मिलिहे घर में बाड़ जवना
जिनगी समझि लऽ बाबू काँचे के खेलौना ।

लाल रंग के डोली आई लाले रही ओहार
ले चलिहें तहके डोली पर साथे चारि कहार
करम कमाई संगे जाई कइले बाड़ जवना
जिनगी समझि लऽ बाबू काँचे के खेलौना ।

केहू नइखे ए दुनियां में आपन गैर-पराया
बस अंझुराइल बाड़ झूठे धइले बाटे माया
झूठ मूठ के रोवेलऽ तूं जाए की बेर गवना
जिनगी समझि लऽ बाबू काँचे के खेलौना ।

सबके छोड़ "उमेश" बस हरि से नेह लगावऽ
दुनियां के सबसे सुंदर फल राम नाम तूं पावऽ
केहू कहां बचावे आई केतनो देबऽ ओराहना
जिनगी समझि लऽ बाबू काँचे के खेलौना ।`,
      format: "poetry" as const,
      coverImageUrl: "/uploads/seed/nirgun-umesh-chaube.jpg",
      cardImageUrl: "/uploads/seed/nirgun-umesh-chaube.jpg",
      categorySlug: "loksahitya",
      authorSlug: "umesh-chaube-ashk",
      isFeatured: false,
      isBreaking: false,
      publishedAt: "2026-12-12T12:00:00.000Z",
    },
    {
      slug: "lukar-ke-hath-se-likhal-ank-1972",
      title: "लुकार के हाथ से लिखल अंक (1972) — भोजपुरी पत्रकारिता के अनमोल धरोहर",
      subtitle: "डॉ॰ सत्यदेव ओझा द्वारा संपादित हस्तलिखित 'मनोरंजन स्मृति अंक 27'",
      excerpt:
        "साल 1972 के लुकार पत्रिका के हस्तलिखित अंक आज के पीढ़ी खातिर धरोहर से कम नइखे। जानीं भोजपुरी पत्रिका के एह स्वर्णिम इतिहास के बारे में।",
      body: `लुकार, भोजपुरी भाषा आ साहित्य खातिर बड़ा एगो नामी पत्रिका के नाव हऽ। लमहर समय से ई पत्रिका भोजपुरी भाषा खातिर काम क रहल बडुवे।

लुकार के ई अंक "मनोरंजन स्मृति अंक 27_1972 (हस्त लिखित)" दू-तीन माने में बड़ा बेहतरीन बा। बिना आज के डिजिटल फॉन्ट, कंप्यूटर आ ऑफसेट प्रेस के, खाली कलम आ जज्बा के बल प पूरा साहित्यिक अंक तैयार कइल एगो साधना के काम रहे।

## धरोहर के संरक्षण

डॉ॰ सत्यदेव ओझा के संपादन में निकलल ई अंक (सन् 1972) भोजपुरी साहित्य परिषद द्वारा सीमित प्रचार-प्रसार में प्रकाशित भइल रहे। आज आखर के प्रयास बा कि अइसन दुर्लभ हस्तलिखित अंक, पांडुलिपि आ ऐतिहासिक पत्रिका के डिजिटल रूप में सहेजल जाव।`,
      format: "article" as const,
      coverImageUrl: "/uploads/seed/lukar-1972-archive.jpg",
      cardImageUrl: "/uploads/seed/lukar-1972-archive.jpg",
      categorySlug: "dharohar",
      authorSlug: "aakhar-parivar",
      isFeatured: false,
      isBreaking: false,
      publishedAt: "2026-12-10T10:00:00.000Z",
    },
    {
      slug: "batkuchan-23-pardes-ke-bhav-saurabh-pandey",
      title: "बतकूचन-23: परदेस के भाव आ भोजपुरिया मनई के जद्दोजहद",
      subtitle: "आखर के लोकप्रिय नियमित स्तंभ — सौरभ पाण्डेय",
      excerpt:
        "परदेस बिदेस भा कवनो दोसर देस ना होला। अपना समाज-जवार से दूर अनचिन्हारा समाज में रहिवासी होखे के भाव ही परदेस हऽ।",
      body: `गाँव से चलत घरिया बिसेसर के ई गुमान ना रहे जे परदेस के माने का होला ? खलसा दिल में ना दिमगओ में धुकधुकी बनल रहे।

परदेस बिदेस भा कवनो दोसर देस ना होला। ना ई लमहर दूरी प बसल कवनो जगहा से जानल-जनावल जाला। परदेस में भइल भा रहल एगो भाव हऽ, आपन समाज-जवार से दूर अनचिन्हारा समाज में रहिवासी होखे के भाव।

जमाना भइल, एक समै ई परदेस रंगून आ कलकाता भइल करे। आजकाल के परदेस पंजाब, मुंबई आ सूरत भइल बा। आ मनई तनिका खँखरत परिवार से होखो, त ओकर परदेस दुबई भा दुनिया के कवनो देस हो जाला।`,
      format: "story" as const,
      categorySlug: "katha-kahani",
      authorSlug: "saurabh-pandey",
      isFeatured: false,
      isBreaking: false,
      publishedAt: "2026-12-08T10:00:00.000Z",
    },
    {
      slug: "sanskritik-aa-bauddhik-vividhata-ken-hale",
      title: "सांस्कृतिक आ बौद्धिक विविधता के बिनास आ मातृभाषा के सवाल",
      subtitle: "केन हाल (वर्ल्ड लिटरेचर टुडे, 2007) के उद्धरण के भोजपुरी उल्था",
      excerpt:
        "राजनीतिक रूप से वर्चस्व वाला भाषा आ संस्कृति, देसी भाषा आ संस्कृतियन प हावी हो रहल बाड़ी स — आखर साहित्यिक विमर्श।",
      body: `> सांस्कृतिक आ बौद्धिक विविधता के बिनास के सबसे बाउर प्रभाव, भाषा सभ प पड़ि रहल बा। राजनीतिक रूप से वर्चस्व वाला भाषा आ संस्कृति, देसी भाषा आ संस्कृतियन प हावी हो रहल बाड़ी स। — केन हाल, वर्ल्ड लिटरेचर टुडे, 2007

जब एगो भाषा मरेला, त खाली शब्द ना मरेला — बल्कि ओकरा साथे हजारन साल के खेती-बारी के ज्ञान, ऋतु के गीत, वनस्पति के नाव, लोक-कहाउत आ दुनिया के देखे के एगो अनोखा नजरिया भी मिट जाला।`,
      format: "article" as const,
      coverImageUrl: "/uploads/seed/quote-ken-hale-bookshelf.jpg",
      cardImageUrl: "/uploads/seed/quote-ken-hale-bookshelf.jpg",
      categorySlug: "chintan",
      authorSlug: "sanjay-singh",
      isFeatured: false,
      isBreaking: false,
      publishedAt: "2026-12-05T10:00:00.000Z",
    },
  ];

  for (const p of postData) {
    const existing = await payload.find({
      collection: "posts",
      where: { slug: { equals: p.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (existing.docs.length > 0) continue;

    await payload.create({
      collection: "posts",
      data: {
        title: p.title,
        slug: p.slug,
        subtitle: p.subtitle,
        excerpt: p.excerpt,
        format: p.format,
        content: textToLexical(p.body, p.format === "poetry") as never,
        markdownBody: p.body,
        coverImageUrl: p.coverImageUrl,
        cardImageUrl: p.cardImageUrl,
        category: catIds.get(p.categorySlug)!,
        author: authorIds.get(p.authorSlug)!,
        status: "published",
        isFeatured: p.isFeatured,
        isBreaking: p.isBreaking,
        readingTimeMin: estimateReadingTime(p.body),
        publishedAt: p.publishedAt,
      } as never,
      overrideAccess: true,
    });
  }
  console.log("  ✓ Authentic Bhojpuri posts seeded (with native Lexical JSON!)");

  // 5. Flagship Magazine PDF upload into Payload `magazine-files` + `magazines`
  const magSlug = "aakhar-march-april-2017";
  const existingMag = await payload.find({
    collection: "magazines",
    where: { slug: { equals: magSlug } },
    limit: 1,
    overrideAccess: true,
  });

  if (existingMag.docs.length === 0) {
    const pdfPath = path.resolve(process.cwd(), "brand/sample-magazine.pdf");
    const pdfBuffer = await readFile(pdfPath);

    const uploadedFile = await payload.create({
      collection: "magazine-files",
      data: {
        label: "Aakhar E-Magazine Vol 3 Issue 2 (March-April 2017)",
      },
      file: {
        data: pdfBuffer,
        mimetype: "application/pdf",
        name: "aakhar-march-april-2017.pdf",
        size: pdfBuffer.byteLength,
      },
      overrideAccess: true,
    });

    const createdMag = await payload.create({
      collection: "magazines",
      data: {
        title: "आखर — भोजपुरी ई-पत्रिका (मार्च–अप्रैल 2017)",
        slug: magSlug,
        subtitle: "एगो डेग भोजपुरी साहित्य खातिर · संयुक्त अंक",
        volume: "वर्ष: 3",
        issueNumber: "अंक: 2",
        issuePeriod: "मार्च–अप्रैल 2017",
        issn: "2395-7255",
        description:
          "भिखारी ठाकुर के नाटक आ भोजपुरी समाज, जँतसार लोकगीत, बतकूचन-23, महात्मा गाँधी आ मार्टिन लूथर किंग पर वैचारिक आलेख, कहानी, कविता आ चित्रकथा से समृद्ध 46 पन्ना के विशेष ई-पत्रिका। पहिला 5 पन्ना फ्री पढ़ीं।",
        coverImageUrl: "/uploads/seed/folk-aakhar-banner.jpg",
        pdfFile: uploadedFile.id,
        isPaid: true,
        priceInr: 49,
        freePreviewPages: 5,
        status: "published",
        publishedAt: "2026-12-01T10:00:00.000Z",
        toc: [
          { title: "आपन बात", author: "आखर परिवार", page: 4, section: "स्थाई स्तंभ" },
          { title: "बतकूचन-23", author: "सौरभ पाण्डेय", page: 5, section: "स्थाई स्तंभ" },
          { title: "भोजपुरी लिखे के सीखीं", author: "शशि रंजन मिश्र", page: 9, section: "कविता / ग़ज़ल गीत" },
          { title: "रजा बनारस", author: "शैलजा पाठक", page: 10, section: "कविता / ग़ज़ल गीत" },
          { title: "मनोहर के प्रेम कहानी", author: "प्रीतम पांडे संस्कृत", page: 11, section: "कथा कहानी" },
          { title: "सरेआम लुटल जा रहल बा भोजपुरी के अस्मत", author: "पंकज भारद्वाज", page: 15, section: "चिंतन / बत-कही" },
          { title: "बथान", author: "डॉ. रसिक बिहारी ओझा 'निर्भिक'", page: 17, section: "कथा कहानी" },
          { title: "जँतसार", author: "देवेन्द्र नाथ तिवारी", page: 18, section: "चिंतन / बत-कही" },
          { title: "भोजपुरी भाषा के कवि लोगन के दृष्टि में चम्पारण", author: "प्रो. नित्यानंद ओझा", page: 23, section: "चिंतन / बत-कही" },
          { title: "भिखारी ठाकुर के नाटक आ भोजपुरी समाज", author: "डॉ. प्रमोद कुमार तिवारी", page: 25, section: "चिंतन / बत-कही" },
          { title: "हम द्रौपदी", author: "सरोज सिंह", page: 28, section: "कविता / ग़ज़ल गीत" },
          { title: "महात्मा गाँधी अउरी मार्टिन लूथर किंग के वैचारिक संगम", author: "गौरव सिंह", page: 30, section: "चिंतन / बत-कही" },
          { title: "नशामुक्ति", author: "मनोज कुमार", page: 35, section: "कथा कहानी" },
          { title: "दुख आपन", author: "नूरैन अंसारी", page: 39, section: "कविता / ग़ज़ल गीत" },
          { title: "ललका गुलाब: फिल्म समीक्षा", author: "नबीन कुमार", page: 40, section: "चिंतन / बत-कही" },
          { title: "चित्रकथा", author: "आखर परिवार", page: 42, section: "स्थाई स्तंभ" },
          { title: "राउर बात", author: "पाठक प्रतिक्रिया", page: 44, section: "स्थाई स्तंभ" },
          { title: "निहोरा", author: "आखर परिवार", page: 45, section: "स्थाई स्तंभ" },
        ],
      } as never,
      overrideAccess: true,
    });

    const refreshed = await payload.findByID({
      collection: "magazines",
      id: createdMag.id,
      overrideAccess: true,
    });
    console.log(
      `  ✓ Flagship magazine seeded: ${refreshed.pageCount} full pages, ${refreshed.freePreviewPages} free preview pages (previewPdfKey: ${refreshed.previewPdfKey})`
    );
  }

  console.log("✅ Payload seed complete!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
