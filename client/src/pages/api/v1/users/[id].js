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

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  const { id } = req.query;
  const timestamp = new Date().toISOString();

  if (req.method === 'GET') {
    try {
      const db = getDb();
      const currentUser = getOptionalUser(req);
      const currentUserId = currentUser ? currentUser.id : null;
      const user = await db('users').where({ id }).first();
      if (!user) {
        return res.status(404).json({ error: { message: 'User not found' } });
      }

      const [pinsCount, followingCount, followersCount] = await Promise.all([
        db('pins').where({ user_id: id }).count('id as count').first(),
        db('follows').where({ follower_id: id }).count('id as count').first(),
        db('follows').where({ following_id: id }).count('id as count').first(),
      ]);

      let isFollowing = null;
      let isFollowingYou = null;
      if (currentUserId) {
        [isFollowing, isFollowingYou] = await Promise.all([
          db('follows').where({ follower_id: currentUserId, following_id: id }).first(),
          db('follows').where({ follower_id: id, following_id: currentUserId }).first(),
        ]);
      }

      return res.status(200).json({
        id: user.id,
        username: user.username,
        avatar_url: user.avatar_url,
        bio: user.bio,
        created_at: user.created_at,
        location: user.location,
        nationality: user.nationality,
        date_of_birth: user.date_of_birth,
        profile_default_tab: user.profile_default_tab || 'pins',
        pinsCount: parseInt(pinsCount.count, 10),
        followingCount: parseInt(followingCount.count, 10),
        followersCount: parseInt(followersCount.count, 10),
        pins_count: parseInt(pinsCount.count, 10),
        following_count: parseInt(followingCount.count, 10),
        follower_count: parseInt(followersCount.count, 10),
        is_following: !!isFollowing,
        is_following_you: !!isFollowingYou,
      });
    } catch (err) {
      console.error(`[${timestamp}] Error fetching user profile:`, err.message);
      return res.status(500).json({ error: { message: 'Internal Server Error' } });
    }
  }

  if (req.method === 'PUT') {
    const authUser = requireAuth(req, res);
    if (!authUser) return;

    try {
      const db = getDb();
      if (parseInt(id, 10) !== authUser.id) {
        return res.status(403).json({ error: { message: 'Unauthorized' } });
      }

      const contentType = req.headers['content-type'] || '';
      let fields = {};
      let file = null;

      if (contentType.includes('multipart/form-data')) {
        const parsed = await parseMultipartForm(req, {
          maxFileSize: 2 * 1024 * 1024,
          fieldName: 'avatar',
        });
        fields = parsed.fields;
        file = parsed.file;
      } else {
        fields = await readJsonBody(req);
      }

      const { username, bio, location, nationality, date_of_birth, email, profile_default_tab } = fields;
      const updates = { updated_at: new Date() };

      if (username !== undefined) updates.username = String(username).trim();
      if (email !== undefined) updates.email = String(email).trim();
      if (bio !== undefined) updates.bio = bio;
      if (location !== undefined) updates.location = location;
      if (nationality !== undefined) updates.nationality = nationality;
      if (date_of_birth !== undefined) {
        updates.date_of_birth = date_of_birth || null;
      }
      if (profile_default_tab !== undefined) {
        updates.profile_default_tab = profile_default_tab;
      }

      if (file) {
        const supabase = getSupabaseAdmin();
        const oldUserData = await db('users')
          .where({ id: authUser.id })
          .select('avatar_url')
          .first();

        if (oldUserData?.avatar_url?.includes('supabase')) {
          const oldFileName = oldUserData.avatar_url.split('/').pop();
          if (oldFileName && oldFileName !== 'default-avatar.gif') {
            await supabase.storage.from('avatars').remove([oldFileName]);
          }
        }

        const fileExt = path.extname(file.originalname);
        const fileName = `avatar-${authUser.id}-${Date.now()}${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, file.buffer, {
            contentType: file.mimetype,
            cacheControl: '3600',
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('avatars').getPublicUrl(fileName);

        updates.avatar_url = publicUrl;
      }

      if (Object.keys(updates).length > 1 || file) {
        await db('users').where({ id: authUser.id }).update(updates);
      }

      const updatedUser = await db('users')
        .where({ id: authUser.id })
        .select(
          'id',
          'username',
          'email',
          'avatar_url',
          'bio',
          'created_at',
          'location',
          'nationality',
          'date_of_birth',
          'profile_default_tab'
        )
        .first();

      return res.status(200).json(updatedUser);
    } catch (err) {
      console.error(`[${timestamp}] Update profile error:`, err);
      const statusCode = err.statusCode || 500;
      return res.status(statusCode).json({
        error: {
          message: 'Internal server error while updating profile',
          details: err.message,
          timestamp,
        },
      });
    }
  }

  return methodNotAllowed(res, ['GET', 'PUT']);
}
