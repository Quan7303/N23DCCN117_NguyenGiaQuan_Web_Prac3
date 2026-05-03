const express = require('express');
const cors    = require('cors');
const fs      = require('fs').promises;
const path    = require('path');
const app     = express();

app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use((req, _, next) => { console.log(req.method, req.url); next() });

// Nâng cao 3 — Lưu dữ liệu vào file JSON
const PATH = path.join(__dirname, 'data.json');

async function readData() {
  try {
    const raw = await fs.readFile(PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (error) {
    // Nếu file chưa tồn tại, trả về data mặc định
    return { posts: [], comments: [] };
  }
}

async function writeData(data) {
  await fs.writeFile(PATH, JSON.stringify(data, null, 2));
}

// Lấy danh sách bài viết (kèm số lượng comment)
app.get('/api/posts', async (req, res) => {
  const data = await readData();
  const postsWithCount = data.posts.map(p => ({
    ...p,
    commentCount: data.comments.filter(c => c.postId === p.id).length
  }));
  res.json(postsWithCount);
});

// Lấy 1 bài viết chi tiết
app.get('/api/posts/:id', async (req, res) => {
  const id   = Number(req.params.id);
  const data = await readData();
  const post = data.posts.find(p => p.id === id);

  if (!post)
    return res.status(404).json({ error: 'Không tìm thấy bài viết' });

  res.json({
    ...post,
    commentCount: data.comments.filter(c => c.postId === id).length
  });
});

app.post('/api/posts', async (req, res) => {
  const { title, content, author } = req.body;
  if (!title || !content || !author)
    return res.status(400).json({ error: 'Thiếu dữ liệu' });

  const data = await readData();
  const newPost = {
    id: Date.now(),
    title,
    content,
    author,
    createdAt: new Date().toISOString()
  };
  data.posts.push(newPost);
  await writeData(data);
  res.status(201).json(newPost);
});

app.put('/api/posts/:id', async (req, res) => {
  const id    = Number(req.params.id);
  const data  = await readData();
  const index = data.posts.findIndex(p => p.id === id);

  if (index === -1)
    return res.status(404).json({ error: 'Không tìm thấy' });

  data.posts[index] = { ...data.posts[index], ...req.body };
  await writeData(data);
  res.json(data.posts[index]);
});

app.delete('/api/posts/:id', async (req, res) => {
  const id    = Number(req.params.id);
  const data  = await readData();
  const index = data.posts.findIndex(p => p.id === id);

  if (index === -1)
    return res.status(404).json({ error: 'Không tìm thấy bài viết' });

  data.posts.splice(index, 1);
  // Nâng cao 4: Xoá luôn các comment của bài viết này
  data.comments = data.comments.filter(c => c.postId !== id);
  
  await writeData(data);
  res.json({ message: 'Đã xoá thành công' });
});

// ========================
// Nâng cao 4 — COMMENTS
// ========================

app.get('/api/posts/:id/comments', async (req, res) => {
  const postId = Number(req.params.id);
  const data = await readData();
  const postComments = data.comments.filter(c => c.postId === postId);
  res.json(postComments);
});

app.post('/api/posts/:id/comments', async (req, res) => {
  const postId = Number(req.params.id);
  const data   = await readData();
  const post   = data.posts.find(p => p.id === postId);

  if (!post)
    return res.status(404).json({ error: 'Không tìm thấy bài viết' });

  const { author, content } = req.body;
  if (!author || !content)
    return res.status(400).json({ error: 'Thiếu dữ liệu' });

  const newComment = {
    id: Date.now(),
    postId,
    author,
    content,
    createdAt: new Date().toISOString()
  };
  data.comments.push(newComment);
  await writeData(data);
  res.status(201).json(newComment);
});

app.delete('/api/comments/:commentId', async (req, res) => {
  const commentId = Number(req.params.commentId);
  const data = await readData();
  const index = data.comments.findIndex(c => c.id === commentId);

  if (index === -1)
    return res.status(404).json({ error: 'Không tìm thấy bình luận' });

  data.comments.splice(index, 1);
  await writeData(data);
  res.json({ message: 'Đã xoá bình luận' });
});

app.listen(5000, () =>
  console.log('Backend chạy tại port :5000')
);
