import React, { useState, useEffect } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  MessageSquare,
  Image as ImageIcon,
  Send,
  Trash2,
  X,
  User,
  Clock,
  MessageCircle,
  CornerDownRight
} from 'lucide-react';
import type { FamilyPost, FamilyPostComment } from './types';
import {
  listFamilyPosts,
  saveFamilyPost,
  deleteFamilyPost,
  uploadFamilyMedia,
  getAuthenticatedMediaUrl,
  releaseAuthenticatedMediaUrl,
  listFamilyPostComments,
  addFamilyPostComment,
  parseFamilyError
} from './familyApi';
import { compressImage } from './imageUtils';
import { ImageLightboxModal } from './ImageLightboxModal';

interface FamilyFeedProps {
  client: SupabaseClient;
  householdId: string;
  currentUserId?: string;
  onError: (msg: string) => void;
}

export function FamilyFeed({
  client,
  householdId,
  currentUserId,
  onError
}: FamilyFeedProps) {
  const [posts, setPosts] = useState<FamilyPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [newText, setNewText] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [postMediaUrls, setPostMediaUrls] = useState<Record<string, string>>({});

  // Lightbox Zoom state
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Comments state keyed by post ID
  const [commentsMap, setCommentsMap] = useState<Record<string, FamilyPostComment[]>>({
    'preview-post-1': [
      {
        id: 'c-prev-1',
        post_id: 'preview-post-1',
        household_id: householdId,
        created_by: 'user-2',
        author_name: 'Ibu Siti',
        body: 'Aamiin ya rabbal alamin, semangat kerjanya bapak & keluarga 🤲❤️',
        created_at: new Date(Date.now() - 3600000).toISOString(),
        updated_at: new Date(Date.now() - 3600000).toISOString()
      }
    ],
    'preview-post-2': [
      {
        id: 'c-prev-2',
        post_id: 'preview-post-2',
        household_id: householdId,
        created_by: 'user-1',
        author_name: 'Bapak Budi',
        body: 'Pintar anak bapak! Nanti sore bapak bawakan biskuit kesukaannya ya 👶🍪',
        created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
        updated_at: new Date(Date.now() - 3600000 * 3).toISOString()
      }
    ]
  });

  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({
    'preview-post-1': true // Expand first post comments by default
  });
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [submittingComment, setSubmittingComment] = useState<Record<string, boolean>>({});

  const fetchPosts = async () => {
    try {
      setLoading(true);
      if (!currentUserId && typeof window !== 'undefined' && window.location.port === '6100') {
        setPosts([
          {
            id: 'preview-post-1',
            household_id: householdId,
            created_by: 'current',
            body: 'Selamat pagi keluarga! Semoga hari ini lancar dan berkah selalu ☀️',
            image_path: null,
            revision: 1,
            deleted_at: null,
            created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
            updated_at: new Date(Date.now() - 3600000 * 2).toISOString()
          },
          {
            id: 'preview-post-2',
            household_id: householdId,
            created_by: 'current',
            body: 'Rayyan tadi pagi sudah sarapan bubur ayam habis sepiring, sekarang lagi tidur siang 👶💤',
            image_path: null,
            revision: 1,
            deleted_at: null,
            created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
            updated_at: new Date(Date.now() - 3600000 * 5).toISOString()
          }
        ]);
        setLoading(false);
        return;
      }
      const data = await listFamilyPosts(client, 30);
      setPosts(data);

      for (const p of data) {
        if (p.image_path && !postMediaUrls[p.image_path]) {
          try {
            const url = await getAuthenticatedMediaUrl(client, p.image_path);
            setPostMediaUrls((prev) => ({ ...prev, [p.image_path!]: url }));
          } catch (_) {}
        }
      }
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal memuat kabar keluarga'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
    return () => {
      for (const p of posts) {
        if (p.image_path) {
          releaseAuthenticatedMediaUrl(p.image_path);
        }
      }
    };
  }, [client]);

  // Photo Select with automatic client-side compression
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError('Berkas harus berupa gambar foto');
      return;
    }
    try {
      const { blob, previewUrl } = await compressImage(file, 1200, 0.82);
      setSelectedPhoto(new File([blob], file.name, { type: 'image/webp' }));
      setPhotoPreview(previewUrl);
    } catch (err: any) {
      onError(err?.message || 'Gagal memproses gambar foto');
    }
  };

  // Submit Post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) {
      onError('Tuliskan kabar atau cerita keluarga terlebih dahulu');
      return;
    }

    try {
      setBusy(true);

      // Local preview fallback or preview household (works instantly)
      if (!currentUserId || householdId.startsWith('preview-') || (typeof window !== 'undefined' && window.location.port === '6100')) {
        const localId = 'post-' + Date.now();
        const fakePath = photoPreview ? `local-img-${localId}` : null;
        if (fakePath && photoPreview) {
          setPostMediaUrls((prev) => ({ ...prev, [fakePath]: photoPreview }));
        }

        const newPost: FamilyPost = {
          id: localId,
          household_id: householdId,
          created_by: currentUserId || 'current-user',
          body: newText.trim(),
          image_path: fakePath,
          revision: 1,
          deleted_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        setPosts((prev) => [newPost, ...prev]);
        setNewText('');
        setSelectedPhoto(null);
        setPhotoPreview(null);
        setBusy(false);
        return;
      }

      // Live authenticated backend
      const created = await saveFamilyPost(client, {
        id: null,
        expectedRevision: null,
        body: newText.trim()
      });

      if (selectedPhoto) {
        const uuid = crypto.randomUUID();
        const path = `${householdId}/posts/${created.id}/${uuid}.webp`;
        await uploadFamilyMedia(client, path, selectedPhoto, 'image/webp');

        await saveFamilyPost(client, {
          id: created.id,
          expectedRevision: created.revision,
          body: newText.trim(),
          imagePath: path
        });
      }

      setNewText('');
      setSelectedPhoto(null);
      setPhotoPreview(null);
      await fetchPosts();
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal membagikan kabar keluarga'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!window.confirm('Hapus kabar keluarga ini?')) return;
    try {
      setBusy(true);
      if (id.startsWith('preview-') || id.startsWith('post-') || !currentUserId) {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setBusy(false);
        return;
      }
      await deleteFamilyPost(client, id);
      await fetchPosts();
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal menghapus kabar'));
    } finally {
      setBusy(false);
    }
  };

  // Toggle & fetch comments for a post
  const toggleComments = async (postId: string) => {
    const nextState = !expandedComments[postId];
    setExpandedComments((prev) => ({ ...prev, [postId]: nextState }));

    // Fetch comments from remote backend if not already loaded and in live mode
    if (nextState && !postId.startsWith('preview-') && !postId.startsWith('post-') && currentUserId) {
      try {
        const comments = await listFamilyPostComments(client, postId);
        setCommentsMap((prev) => ({ ...prev, [postId]: comments }));
      } catch (_) {}
    }
  };

  // Submit a comment reply
  const handleSubmitComment = async (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const draft = commentDrafts[postId]?.trim();
    if (!draft) return;

    try {
      setSubmittingComment((prev) => ({ ...prev, [postId]: true }));

      // Preview / mock fallback
      if (postId.startsWith('preview-') || postId.startsWith('post-') || !currentUserId) {
        const localComment: FamilyPostComment = {
          id: 'c-loc-' + Date.now(),
          post_id: postId,
          household_id: householdId,
          created_by: currentUserId || 'current-user',
          author_name: 'Anda',
          body: draft,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        setCommentsMap((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), localComment]
        }));
        setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
        return;
      }

      // Live Supabase RPC
      const created = await addFamilyPostComment(client, postId, draft);
      setCommentsMap((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), created]
      }));
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal mengirim komentar'));
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const formatPostTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <section className="family-feed-card" aria-label="Kabar Keluarga Privat">
      <div className="feed-card-header">
        <h3 className="feed-card-title">
          <MessageSquare size={16} className="text-blue-600" />
          <span>Kabar Keluarga</span>
        </h3>
        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Privat Serumah</span>
      </div>

      {/* Share Box */}
      <form onSubmit={handleCreatePost} className="feed-input-box">
        <textarea
          rows={2}
          maxLength={2000}
          className="feed-textarea"
          placeholder="Bagikan cerita, foto kegiatan, atau kabar kecil hari ini..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
        />

        {photoPreview && (
          <div style={{ position: 'relative', width: '90px', height: '90px', marginBottom: '0.5rem' }}>
            <img
              src={photoPreview}
              alt="Pratinjau foto kabar"
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }}
            />
            <button
              type="button"
              onClick={() => {
                setSelectedPhoto(null);
                setPhotoPreview(null);
              }}
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                borderRadius: '50%',
                width: '20px',
                height: '20px',
                cursor: 'pointer'
              }}
            >
              <X size={12} />
            </button>
          </div>
        )}

        <div className="feed-bottom-toolbar">
          <label className="feed-photo-btn">
            <ImageIcon size={15} />
            <span>{selectedPhoto ? selectedPhoto.name.slice(0, 14) + '…' : 'Tambah Foto'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              style={{ display: 'none' }}
            />
          </label>

          <button
            type="submit"
            className="feed-submit-btn"
            disabled={busy || !newText.trim()}
          >
            <Send size={13} />
            <span>{busy ? 'Mengirim…' : 'Bagikan'}</span>
          </button>
        </div>
      </form>

      {/* Stream */}
      {loading ? (
        <div className="cal-agenda-empty">Memuat kabar keluarga…</div>
      ) : posts.length === 0 ? (
        <div className="cal-agenda-empty">Belum ada kabar keluarga yang dibagikan.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {posts.map((post) => {
            const comments = commentsMap[post.id] || [];
            const isCommentsOpen = !!expandedComments[post.id];

            return (
              <div key={post.id} className="feed-post-card">
                {/* Post Head */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div className="feed-author-avatar">
                      <User size={13} />
                    </div>
                    <div>
                      <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>
                        {post.created_by === currentUserId ? 'Anda' : 'Anggota Keluarga'}
                      </strong>
                      <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: '6px' }}>
                        • {formatPostTime(post.created_at)}
                      </span>
                    </div>
                  </div>

                  {post.created_by === currentUserId && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        padding: '2px'
                      }}
                      title="Hapus"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {/* Post Body */}
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#334155', lineHeight: 1.45 }}>
                  {post.body}
                </p>

                {/* Photo Thumbnail with Click to Zoom */}
                {post.image_path && postMediaUrls[post.image_path] && (
                  <div
                    className="feed-photo-thumbnail-box"
                    onClick={() => setLightboxImage(postMediaUrls[post.image_path!])}
                    title="Klik untuk memperbesar foto"
                  >
                    <img
                      src={postMediaUrls[post.image_path]}
                      alt="Foto kabar"
                      className="feed-post-photo"
                    />
                    <span className="photo-zoom-badge">🔍 Perbesar Foto</span>
                  </div>
                )}

                {/* Post Actions: Komentar */}
                <div className="feed-post-actions-bar">
                  <button
                    type="button"
                    className="feed-comment-toggle-btn"
                    onClick={() => toggleComments(post.id)}
                  >
                    <MessageCircle size={14} />
                    <span>
                      Komentar {comments.length > 0 ? `(${comments.length})` : ''}
                    </span>
                  </button>
                </div>

                {/* Collapsible Comments Thread */}
                {isCommentsOpen && (
                  <div className="feed-comments-thread">
                    {/* Comments List */}
                    {comments.length > 0 ? (
                      <div className="feed-comments-list">
                        {comments.map((comment) => (
                          <div key={comment.id} className="feed-comment-item">
                            <div className="feed-comment-head">
                              <span className="feed-comment-author">{comment.author_name}</span>
                              <span className="feed-comment-time">{formatPostTime(comment.created_at)}</span>
                            </div>
                            <p className="feed-comment-body">{comment.body}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="feed-no-comments">Belum ada balasan. Jadilah yang pertama berkomentar!</div>
                    )}

                    {/* Quick Reply Form */}
                    <form
                      onSubmit={(e) => handleSubmitComment(post.id, e)}
                      className="feed-comment-form"
                    >
                      <input
                        type="text"
                        className="feed-comment-input"
                        placeholder="Tulis balasan untuk keluarga..."
                        maxLength={1000}
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                      />
                      <button
                        type="submit"
                        className="feed-comment-send-btn"
                        disabled={submittingComment[post.id] || !(commentDrafts[post.id]?.trim())}
                        title="Kirim Komentar"
                      >
                        <Send size={12} />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal for Photo Zoom */}
      {lightboxImage && (
        <ImageLightboxModal
          src={lightboxImage}
          alt="Foto Kabar Keluarga"
          onClose={() => setLightboxImage(null)}
        />
      )}
    </section>
  );
}
