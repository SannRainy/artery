import bcrypt from 'bcrypt';
import { getDb } from '../src/lib/server/db.js';
import { ensureBoardPinsTable } from '../src/lib/server/boards.js';
import { ensureSocialTables } from '../src/lib/server/social.js';

const DEMO_USERS = [
  {
    username: 'demo_creator',
    email: 'demo@arteryproject.me',
    bio: 'Akun demo utama Artery Project — ilustrator & digital artist.',
    location: 'Jakarta, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-demo/200/200',
  },
  {
    username: 'kira_pixel',
    email: 'kira@arteryproject.me',
    bio: 'Pixel artist & retro game sprite designer.',
    location: 'Bandung, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-kira/200/200',
  },
  {
    username: 'sora_illust',
    email: 'sora@arteryproject.me',
    bio: 'Character illustrator & concept artist.',
    location: 'Yogyakarta, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-sora/200/200',
  },
  {
    username: 'ren_sketch',
    email: 'ren@arteryproject.me',
    bio: 'Daily ink & pencil sketches. Open for commissions.',
    location: 'Surabaya, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-ren/200/200',
  },
  {
    username: 'mika_anime',
    email: 'mika@arteryproject.me',
    bio: 'Anime fanart & original character lore builder.',
    location: 'Bali, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-mika/200/200',
  },
  {
    username: 'hana_palette',
    email: 'hana@arteryproject.me',
    bio: 'Watercolor & digital environment painter.',
    location: 'Malang, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-hana/200/200',
  },
  {
    username: 'leo_frame',
    email: 'leo@arteryproject.me',
    bio: 'Visual storyteller, UI/UX & poster design enthusiast.',
    location: 'Medan, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-leo/200/200',
  },
  {
    username: 'yuna_studio',
    email: 'yuna@arteryproject.me',
    bio: 'Chibi, emote, & stylized character designer.',
    location: 'Semarang, Indonesia',
    nationality: 'Indonesia',
    avatar_url: 'https://picsum.photos/seed/avatar-yuna/200/200',
  },
];

const PIN_TEMPLATES = [
  { title: 'Cyberpunk Knight Sprite', category: 'Pixel char', tags: ['pixel art', 'cyberpunk', 'game asset'], w: 600, h: 750 },
  { title: 'Sunset Rooftop Illustration', category: 'Illustration', tags: ['sunset', 'digital art', 'scenery'], w: 600, h: 820 },
  { title: 'Samurai Girl Sketch', category: 'Sketsa anime', tags: ['anime', 'samurai', 'lineart'], w: 600, h: 780 },
  { title: 'Charcoal Portrait Study', category: 'Sketsa', tags: ['portrait', 'pencil', 'study'], w: 600, h: 720 },
  { title: 'Forest Guardian OC', category: 'Ilustrasi karakter', tags: ['oc', 'fantasy', 'character design'], w: 600, h: 860 },
  { title: '8-Bit Dungeon Boss', category: 'Pixel char', tags: ['retro', '8bit', 'boss'], w: 600, h: 640 },
  { title: 'Neon Rain Alleyway', category: 'Illustration', tags: ['neon', 'rain', 'cityscape'], w: 600, h: 840 },
  { title: 'Shonen Battle Pose', category: 'Sketsa anime', tags: ['action', 'shonen', 'dynamic'], w: 600, h: 800 },
  { title: 'Architectural Ink Study', category: 'Sketsa', tags: ['ink', 'architecture', 'urban'], w: 600, h: 700 },
  { title: 'Mecha Pilot Concept', category: 'Ilustrasi karakter', tags: ['mecha', 'scifi', 'concept art'], w: 600, h: 850 },
  { title: 'Cozy Cafe Isometric Pixel', category: 'Pixel char', tags: ['isometric', 'cozy', 'pixel'], w: 600, h: 680 },
  { title: 'Floating Islands Fantasy', category: 'Illustration', tags: ['fantasy', 'landscape', 'clouds'], w: 600, h: 790 },
  { title: 'Magical Girl Transformation', category: 'Sketsa anime', tags: ['magical', 'sparkle', 'anime'], w: 600, h: 830 },
  { title: 'Anatomy Hand Studies', category: 'Sketsa', tags: ['anatomy', 'hands', 'practice'], w: 600, h: 740 },
  { title: 'Alchemist Apprentice OC', category: 'Ilustrasi karakter', tags: ['alchemy', 'rpg', 'character'], w: 600, h: 810 },
  { title: 'Slime Companion Sprite Sheet', category: 'Pixel char', tags: ['slime', 'cute', 'rpg'], w: 600, h: 650 },
  { title: 'Autumn Shrine Path', category: 'Illustration', tags: ['autumn', 'shrine', 'warm'], w: 600, h: 870 },
  { title: 'Manga Panel Draft #12', category: 'Sketsa anime', tags: ['manga', 'screentone', 'draft'], w: 600, h: 760 },
  { title: 'Botanical Sketchbook Page', category: 'Sketsa', tags: ['botanical', 'leaves', 'sketchbook'], w: 600, h: 730 },
  { title: 'Starlight Mage Design', category: 'Ilustrasi karakter', tags: ['mage', 'stars', 'cape'], w: 600, h: 880 },
  { title: 'Retro Arcade Fighter', category: 'Pixel char', tags: ['arcade', 'fighter', '16bit'], w: 600, h: 710 },
  { title: 'Midnight Ramen Stall', category: 'Illustration', tags: ['ramen', 'night', 'lofi'], w: 600, h: 800 },
  { title: 'Chibi Mascot Expressions', category: 'Sketsa anime', tags: ['chibi', 'emote', 'expression'], w: 600, h: 670 },
  { title: 'Gesture Drawing 5-Min', category: 'Sketsa', tags: ['gesture', 'figure', 'quick'], w: 600, h: 790 },
];

const COMMENTS_POOL = [
  'Keren banget komposisinya, warna shadow-nya dapet!',
  'Lineart-nya rapi parah, pakai brush apa nih?',
  'Suka banget sama atmosfernya, langsung masuk board inspirasi!',
  'Detail karakternya hidup banget, ditunggu karya selanjutnya!',
  'Palet warnanya hangat dan enak dilihat.',
  'Proporsinya pas banget, mantap!',
];

const REPLIES_POOL = [
  'Setuju banget! Bagian lighting-nya juara.',
  'Makasih banyak apresiasinya!',
  'Iya nih, lagi eksperimen sama palette baru.',
];

const QUOTES_POOL = [
  'Referensi wajib buat proyek ilustrasi minggu ini!',
  'Gaya shading-nya bikin pengen latihan lagi.',
  'Favorit baru di Artery!',
];

const DM_THREADS = [
  ['Halo! Suka banget sama karya pixel art kamu.', 'Makasih banyak! Lagi bikin project game kecil-kecilan nih.', 'Keren! Kalau butuh collab ilustrasi kabari ya.'],
  ['Hai, boleh tanya brush yang dipakai buat sketsa kemarin?', 'Boleh dong, aku pakai default round brush dengan opacity 70%.', 'Sip, makasih infonya!'],
  ['Karya forest guardian-nya keren banget!', 'Thank you! Masih tahap polish detail baju sih.', 'Semangat, hasilnya udah mantap kok!'],
];

async function runSeed() {
  const db = getDb();
  await ensureBoardPinsTable(db);
  await ensureSocialTables(db);

  console.log('1. Seeding users...');
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const users = [];

  for (const u of DEMO_USERS) {
    let existing = await db('users').where({ email: u.email }).first();
    if (!existing) {
      const [inserted] = await db('users')
        .insert({
          username: u.username,
          email: u.email,
          password_hash: passwordHash,
          is_verified: true,
          avatar_url: u.avatar_url,
          bio: u.bio,
          location: u.location,
          nationality: u.nationality,
          profile_default_tab: 'pins',
        })
        .returning('*');
      existing = inserted;
    }
    users.push(existing);
  }

  console.log(`   -> ${users.length} users ready.`);

  console.log('2. Seeding pins & tags...');
  const pins = [];
  for (let i = 0; i < PIN_TEMPLATES.length; i += 1) {
    const tpl = PIN_TEMPLATES[i];
    const author = users[i % users.length];
    let pin = await db('pins').where({ title: tpl.title, user_id: author.id }).first();

    if (!pin) {
      const [inserted] = await db('pins')
        .insert({
          title: tpl.title,
          description: `${tpl.title} — dibuat oleh @${author.username} untuk komunitas kreatif Artery.`,
          image_url: `https://picsum.photos/seed/artery-pin-${i + 1}/${tpl.w}/${tpl.h}`,
          user_id: author.id,
          created_at: new Date(Date.now() - i * 3600 * 1000 * 3),
        })
        .returning('*');
      pin = inserted;

      const tagNames = [tpl.category.toLowerCase(), ...tpl.tags.map((t) => t.toLowerCase())];
      for (const name of new Set(tagNames)) {
        let tag = await db('tags').where({ name }).first();
        if (!tag) {
          [tag] = await db('tags').insert({ name }).returning('*');
        }
        await db('pin_tags')
          .insert({ pin_id: pin.id, tag_id: tag.id })
          .onConflict(['pin_id', 'tag_id'])
          .ignore();
      }
    }
    pins.push(pin);
  }
  console.log(`   -> ${pins.length} pins ready.`);

  console.log('3. Seeding follows, likes, comments, replies, reposts, boards...');
  for (let i = 0; i < users.length; i += 1) {
    const follower = users[i];
    for (let j = 1; j <= 3; j += 1) {
      const target = users[(i + j) % users.length];
      await db('follows')
        .insert({ follower_id: follower.id, following_id: target.id })
        .onConflict(['follower_id', 'following_id'])
        .ignore();
    }

    const boardTitle = `Inspirasi ${follower.username}`;
    let board = await db('boards').where({ user_id: follower.id, title: boardTitle }).first();
    if (!board) {
      [board] = await db('boards')
        .insert({
          title: boardTitle,
          description: 'Kumpulan referensi dan karya pilihan.',
          is_private: false,
          user_id: follower.id,
        })
        .returning('*');
    }

    for (let k = 0; k < 4; k += 1) {
      const pinToSave = pins[(i * 3 + k) % pins.length];
      await db('board_pins')
        .insert({ board_id: board.id, pin_id: pinToSave.id })
        .onConflict(['board_id', 'pin_id'])
        .ignore();
    }
  }

  for (let i = 0; i < pins.length; i += 1) {
    const pin = pins[i];
    for (let uIdx = 0; uIdx < 4; uIdx += 1) {
      const actor = users[(i + uIdx + 1) % users.length];
      await db('pin_likes')
        .insert({ pin_id: pin.id, user_id: actor.id })
        .onConflict(['pin_id', 'user_id'])
        .ignore();
    }

    const existingComments = await db('pin_comments').where({ pin_id: pin.id }).count('id as count').first();
    if (parseInt(existingComments?.count, 10) === 0) {
      const commenter = users[(i + 1) % users.length];
      const replier = users[(i + 2) % users.length];
      const [parentComment] = await db('pin_comments')
        .insert({
          pin_id: pin.id,
          user_id: commenter.id,
          text: COMMENTS_POOL[i % COMMENTS_POOL.length],
        })
        .returning('*');

      await db('pin_comments').insert({
        pin_id: pin.id,
        user_id: replier.id,
        parent_id: parentComment.id,
        text: REPLIES_POOL[i % REPLIES_POOL.length],
      });

      await db('comment_likes')
        .insert({ comment_id: parentComment.id, user_id: replier.id })
        .onConflict(['comment_id', 'user_id'])
        .ignore();

      if (pin.user_id !== commenter.id) {
        await db('notifications').insert({
          user_id: pin.user_id,
          actor_id: commenter.id,
          type: 'comment',
          entity_id: pin.id,
          is_read: false,
        });
      }
    }

    if (i % 2 === 0) {
      const reposter = users[(i + 3) % users.length];
      await db('pin_reposts')
        .insert({
          pin_id: pin.id,
          user_id: reposter.id,
          quote_text: QUOTES_POOL[i % QUOTES_POOL.length],
        })
        .onConflict(['pin_id', 'user_id'])
        .ignore();
    }
  }

  console.log('4. Seeding direct message conversations...');
  for (let i = 0; i < DM_THREADS.length; i += 1) {
    const userA = users[0];
    const userB = users[i + 1];
    const existingConvo = await db('conversation_participants as cp1')
      .join('conversation_participants as cp2', 'cp1.conversation_id', 'cp2.conversation_id')
      .where('cp1.user_id', userA.id)
      .andWhere('cp2.user_id', userB.id)
      .select('cp1.conversation_id')
      .first();

    if (!existingConvo) {
      const [convo] = await db('conversations').insert({}).returning('*');
      await db('conversation_participants').insert([
        { conversation_id: convo.id, user_id: userA.id },
        { conversation_id: convo.id, user_id: userB.id },
      ]);

      const thread = DM_THREADS[i];
      for (let m = 0; m < thread.length; m += 1) {
        await db('messages').insert({
          conversation_id: convo.id,
          sender_id: m % 2 === 0 ? userA.id : userB.id,
          text: thread[m],
          created_at: new Date(Date.now() - (thread.length - m) * 60000),
        });
      }
    }
  }

  console.log('Seed completed successfully! (Default demo password: Password123!)');
  await db.destroy();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
