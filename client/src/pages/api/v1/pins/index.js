import path from 'path';
import { getDb } from '../../../../lib/server/db';
import { getSupabaseAdmin } from '../../../../lib/server/supabase';
import { getOptionalUser, requireAuth, methodNotAllowed } from '../../../../lib/server/auth';
import { parseMultipartForm } from '../../../../lib/server/upload';

export const config = {
  api: {
    bodyParser: false,
  },
};

const pinBasicColumns = [
  'p.id',
  'p.title',
  'p.description',
  'p.image_url',
  'p.created_at',
  'p.updated_at',
  'p.user_id',
];

export default async function handler(req, res) {
  if (req.method === 'GET') {
    let { page = 1, limit = 30, category = '', user_id: filterUserId, mode, cursor, feed = 'latest' } = req.query;
    page = parseInt(page, 10) || 1;
    limit = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
    const offset = (page - 1) * limit;

    try {
      const db = getDb();
      const currentUser = getOptionalUser(req);
      const currentAuthenticatedUserId = currentUser ? currentUser.id : null;

      if (feed === 'following' && !currentAuthenticatedUserId) {
        return res.status(200).json({
          data: [],
          pagination: { page, limit, hasMore: false, nextCursor: null },
        });
      }

      const pinsQuery = db
        .select(
          ...pinBasicColumns,
          'u.username as user_username',
          'u.avatar_url as user_avatar_url',
          db.raw('(SELECT COUNT(*) FROM pin_likes WHERE pin_likes.pin_id = p.id) as like_count'),
          db.raw('(SELECT COUNT(*) FROM pin_comments WHERE pin_comments.pin_id = p.id) as comment_count')
        )
        .from('pins as p')
        .join('users as u', 'p.user_id', 'u.id');

      if (feed === 'following' && currentAuthenticatedUserId) {
        const followingSubquery = db('follows')
          .where('follower_id', currentAuthenticatedUserId)
          .select('following_id');
        pinsQuery.whereIn('p.user_id', followingSubquery);
      }

      if (filterUserId) {
        pinsQuery.where('p.user_id', filterUserId);
      }

      if (category && category.trim() !== '' && category !== 'Semua') {
        const subquery = db('pin_tags')
          .join('tags', 'pin_tags.tag_id', 'tags.id')
          .where('tags.name', category.trim().toLowerCase())
          .select('pin_tags.pin_id');
        pinsQuery.whereIn('p.id', subquery);
      }

      if (mode === 'random') {
        pinsQuery.orderByRaw('RANDOM()').limit(limit);
      } else if (feed === 'for_you' && !cursor) {
        pinsQuery
          .orderByRaw(
            '(((SELECT COUNT(*) FROM pin_likes WHERE pin_likes.pin_id = p.id) * 2 + (SELECT COUNT(*) FROM pin_comments WHERE pin_comments.pin_id = p.id) * 3 + 1) / POWER(GREATEST(EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 3600, 0) + 2, 1.2)) DESC, p.created_at DESC'
          )
          .limit(limit)
          .offset(offset);
      } else if (cursor) {
        const parsedCursor = new Date(cursor);
        if (!Number.isNaN(parsedCursor.getTime())) {
          pinsQuery.where('p.created_at', '<', parsedCursor);
        }
        pinsQuery.orderBy('p.created_at', 'desc').limit(limit);
      } else {
        pinsQuery.orderBy('p.created_at', 'desc').limit(limit).offset(offset);
      }

      const pinsData = await pinsQuery;
      const pinIds = pinsData.map((p) => p.id);

      const tagsData = pinIds.length
        ? await db('pin_tags as pt')
            .join('tags as t', 'pt.tag_id', 't.id')
            .whereIn('pt.pin_id', pinIds)
            .select('pt.pin_id', 't.id as tag_id', 't.name as tag_name')
        : [];

      const userLikesData =
        currentAuthenticatedUserId && pinIds.length
          ? await db('pin_likes')
              .whereIn('pin_id', pinIds)
              .andWhere('user_id', currentAuthenticatedUserId)
              .select('pin_id')
          : [];

      const likedPinIds = new Set(userLikesData.map((like) => like.pin_id));

      const processedPins = pinsData.map((pin) => ({
        ...pin,
        tags: tagsData
          .filter((tag) => tag.pin_id === pin.id)
          .map((tag) => ({ id: tag.tag_id, name: tag.tag_name })),
        user: {
          id: pin.user_id,
          username: pin.user_username,
          avatar_url: pin.user_avatar_url,
        },
        like_count: parseInt(pin.like_count, 10) || 0,
        comment_count: parseInt(pin.comment_count, 10) || 0,
        is_liked: likedPinIds.has(pin.id),
      }));

      const lastPin = processedPins[processedPins.length - 1];
      const nextCursor =
        processedPins.length === limit && lastPin?.created_at
          ? new Date(lastPin.created_at).toISOString()
          : null;

      return res.status(200).json({
        data: processedPins,
        pagination: {
          page,
          limit,
          hasMore: processedPins.length === limit,
          nextCursor,
        },
      });
    } catch (err) {
      console.error('Failed to fetch pins:', err);
      return res.status(500).json({
        error: { message: 'Failed to fetch pins.', details: err.message },
      });
    }
  }

  if (req.method === 'POST') {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    try {
      const { fields, file } = await parseMultipartForm(req, {
        maxFileSize: 4 * 1024 * 1024,
        fieldName: 'image',
      });

      const { title, description, category, tags: rawTags } = fields;

      if (!title || title.trim().length === 0) {
        return res.status(400).json({ error: { message: 'Title is required.' } });
      }
      if (!file) {
        return res.status(400).json({ error: { message: 'Image file is required.' } });
      }

      const supabase = getSupabaseAdmin();
      const db = getDb();
      const fileName = `pin-${authUser.id}-${Date.now()}${path.extname(file.originalname)}`;

      const { error: uploadError } = await supabase.storage
        .from('pins')
        .upload(fileName, file.buffer, { contentType: file.mimetype });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('pins').getPublicUrl(fileName);

      const newPinResponse = await db.transaction(async (trx) => {
        const [pin] = await trx('pins')
          .insert({
            title: title.trim(),
            description: description ? description.trim() : null,
            image_url: publicUrl,
            user_id: authUser.id,
          })
          .returning('*');

        const tagNamesSet = new Set();
        if (category && category.trim() !== '') {
          tagNamesSet.add(category.trim().toLowerCase());
        }
        if (rawTags && String(rawTags).trim() !== '') {
          String(rawTags)
            .split(',')
            .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
            .filter((t) => t.length > 0 && t.length <= 50)
            .forEach((t) => tagNamesSet.add(t));
        }

        const tagsForNewPin = [];
        for (const tagName of Array.from(tagNamesSet).slice(0, 8)) {
          let tag = await trx('tags').where({ name: tagName }).first();
          if (!tag) {
            [tag] = await trx('tags').insert({ name: tagName }).returning('*');
          }
          await trx('pin_tags')
            .insert({ pin_id: pin.id, tag_id: tag.id })
            .onConflict(['pin_id', 'tag_id'])
            .ignore();
          tagsForNewPin.push({ id: tag.id, name: tag.name });
        }

        const userDetails = await trx('users')
          .where({ id: authUser.id })
          .select('username', 'avatar_url')
          .first();

        return {
          ...pin,
          tags: tagsForNewPin,
          user: {
            id: authUser.id,
            username: userDetails.username,
            avatar_url: userDetails.avatar_url,
          },
          like_count: 0,
          comment_count: 0,
          is_liked: false,
        };
      });

      return res.status(201).json(newPinResponse);
    } catch (err) {
      console.error('Error creating pin:', err);
      const statusCode = err.statusCode || (err.httpCode ? err.httpCode : 500);
      return res.status(statusCode).json({
        error: { message: err.message || 'Failed to create pin.', details: err.message },
      });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
