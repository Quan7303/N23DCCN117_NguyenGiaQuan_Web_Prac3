'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function PostDetailPage() {
  const { id } = useParams();
  const postId = Number(id);
  const queryClient = useQueryClient();
  const [commentAuthor, setCommentAuthor]   = useState('');
  const [commentContent, setCommentContent] = useState('');

  // Fetch bài viết chi tiết
  const { data: post, isLoading: postLoading } = useQuery({
    queryKey: ['post', postId],
    queryFn: () => api.get(`/api/posts/${postId}`).then(r => r.data),
  });

  // Fetch danh sách bình luận
  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', postId],
    queryFn: () => api.get(`/api/posts/${postId}/comments`).then(r => r.data),
  });

  // Nâng cao 4 — Thêm bình luận
  const addCommentMutation = useMutation({
    mutationFn: (data: { author: string; content: string }) =>
      api.post(`/api/posts/${postId}/comments`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] }); // Update count trên trang chủ
      toast.success('Đã thêm bình luận!');
      setCommentAuthor('');
      setCommentContent('');
    },
    onError: () => toast.error('Không thể thêm bình luận!'),
  });

  // Nâng cao 4 — Xoá bình luận
  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: number) => api.delete(`/api/comments/${commentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] }); // Update count trên trang chủ
      toast.success('Đã xoá bình luận');
    },
    onError: () => toast.error('Xoá bình luận thất bại!'),
  });

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentContent.trim()) {
      toast.error('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    addCommentMutation.mutate({ author: commentAuthor, content: commentContent });
  };

  const handleDeleteComment = (commentId: number) => {
    if (!window.confirm('Bạn chắc chắn muốn xoá bình luận này?')) return;
    deleteCommentMutation.mutate(commentId);
  };

  if (postLoading) return <div className="p-6">Đang tải...</div>;
  if (!post) return <div className="p-6">Không tìm thấy bài viết.</div>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Link href="/posts" className="text-blue-600 hover:underline mb-4 inline-block">
        &larr; Quay lại danh sách
      </Link>

      <div className="bg-white p-6 rounded-lg shadow border mb-8">
        <h1 className="text-3xl font-bold mb-2">{post.title}</h1>
        <div className="text-sm text-gray-500 mb-4">
          Tác giả: <span className="font-semibold">{post.author}</span>
        </div>
        <p className="text-gray-800 whitespace-pre-wrap">{post.content}</p>
      </div>

      {/* Nâng cao 4 — Danh sách bình luận */}
      <h2 className="text-xl font-bold mb-4">💬 Bình luận ({comments.length})</h2>
      
      <form onSubmit={handleAddComment} className="mb-6 p-4 bg-gray-50 border rounded">
        <div className="flex gap-2 mb-2">
          <input
            value={commentAuthor}
            onChange={e => setCommentAuthor(e.target.value)}
            placeholder="Tên của bạn"
            className="w-1/3 p-2 border rounded"
          />
          <input
            value={commentContent}
            onChange={e => setCommentContent(e.target.value)}
            placeholder="Nội dung bình luận..."
            className="w-2/3 p-2 border rounded"
          />
        </div>
        <button
          type="submit"
          disabled={addCommentMutation.isPending}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {addCommentMutation.isPending ? 'Đang gửi...' : 'Gửi bình luận'}
        </button>
      </form>

      {commentsLoading ? (
        <p>Đang tải bình luận...</p>
      ) : comments.length === 0 ? (
        <p className="text-gray-500 italic">Chưa có bình luận nào.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c: any) => (
            <div key={c.id} className="p-3 border rounded bg-white flex justify-between items-start">
              <div>
                <p className="font-semibold text-sm">{c.author}</p>
                <p className="text-gray-700">{c.content}</p>
              </div>
              <button
                onClick={() => handleDeleteComment(c.id)}
                className="text-red-500 hover:text-red-700 text-xs font-medium"
              >
                Xoá
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
