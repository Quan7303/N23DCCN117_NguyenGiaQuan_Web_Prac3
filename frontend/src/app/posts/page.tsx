'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function PostsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle]     = useState('');
  const [content, setContent] = useState('');
  const [author, setAuthor]   = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  // Nâng cao 2 — Fetch danh sách — tự cache & refetch
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['posts'],
    queryFn: () => api.get('/api/posts').then(r => r.data)
  });

  // Mutation tạo bài — Bước 6 (axios)
  const createMutation = useMutation({
    mutationFn: () => api.post('/api/posts', { title, content, author }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Đăng bài thành công!');
      setTitle(''); setContent(''); setAuthor('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Có lỗi xảy ra!');
    }
  });

  // Nâng cao 1 — Mutation cập nhật (PUT)
  const updateMutation = useMutation({
    mutationFn: () => api.put(`/api/posts/${editingId}`, { title, content, author }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Cập nhật thành công!');
      setEditingId(null);
      setTitle(''); setContent(''); setAuthor('');
    },
    onError: () => toast.error('Cập nhật thất bại!'),
  });

  // Nâng cao 2 — Mutation xoá — tự invalidate cache sau khi thành công
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/api/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Đã xoá bài viết', { icon: '🗑️' });
    },
    onError: () => toast.error('Xoá thất bại!'),
  });

  // Bước 5 — handleSubmit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  // Bài tập bắt buộc — Phần 2: hàm xoá + revalidate
  const handleDelete = async (id: number) => {
    if (!confirm('Bạn chắc chắn muốn xoá bài viết này?')) return;
    deleteMutation.mutate(id);
  };

  // Nâng cao 1 — Sửa bài viết
  const handleEdit = (post: any) => {
    setEditingId(post.id);
    setTitle(post.title);
    setContent(post.content);
    setAuthor(post.author);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle(''); setContent(''); setAuthor('');
  };

  return (
    <div className='max-w-2xl mx-auto p-6'>
      <h1 className='text-3xl font-bold mb-6'>📝 Quản lý Bài viết</h1>

      {/* Bước 5 — Form tạo bài viết */}
      <form onSubmit={handleSubmit} className='mb-8 space-y-3 p-4 border rounded-lg bg-white shadow'>
        <h2 className='text-xl font-semibold'>
          {editingId ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
        </h2>
        <input value={title}   onChange={e => setTitle(e.target.value)}
          placeholder='Tiêu đề'
          className='w-full p-2 border rounded' />
        <textarea value={content} onChange={e => setContent(e.target.value)}
          placeholder='Nội dung'
          className='w-full p-2 border rounded' rows={3} />
        <input value={author}  onChange={e => setAuthor(e.target.value)}
          placeholder='Tác giả'
          className='w-full p-2 border rounded' />
        <div className='flex gap-2'>
          <button type='submit'
            className='bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600'>
            {editingId ? 'Cập nhật' : 'Đăng bài'}
          </button>
          {editingId && (
            <button type='button' onClick={handleCancelEdit}
              className='bg-gray-300 px-4 py-2 rounded hover:bg-gray-400'>
              Hủy
            </button>
          )}
        </div>
      </form>

      {/* Danh sách bài viết */}
      <h2 className='text-xl font-semibold mb-3'>Danh sách bài viết</h2>
      {isLoading ? (
        <p>Đang tải...</p>
      ) : (
        /* Phần 3 — UI: nút Xoá trong danh sách (y hệt PDF) */
        posts.map((p: any) => (
          <div key={p.id} className='flex justify-between items-center p-3 border rounded mb-2'>
            <div>
              <h3 className='font-bold'>{p.title}</h3>
              <p className='text-sm text-gray-500'>{p.author} · {p.content}</p>
            </div>
            <div className='flex gap-2'>
              <button
                onClick={() => handleEdit(p)}
                className='text-blue-500 hover:text-blue-700 text-sm font-medium'>
                Sửa
              </button>
              <button
                onClick={() => handleDelete(p.id)}
                className='text-red-500 hover:text-red-700 text-sm font-medium'>
                Xoá
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
