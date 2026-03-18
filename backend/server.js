require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');
const subtaskRoutes = require('./routes/subtasks');
const bugReportRoutes = require('./routes/bugReports');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

connectDB();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:3000', methods: ['GET', 'POST'] }
});

app.set('io', io);
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/subtasks', subtaskRoutes);
app.use('/api/bug-reports', bugReportRoutes);

// Socket.io auth and room join
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'jobbyassign-secret');
    socket.userId = decoded.userId;
    next();
  } catch (e) {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  socket.on('joinTask', (taskId) => {
    if (taskId) socket.join(`task:${taskId}`);
  });
  socket.on('leaveTask', (taskId) => {
    if (taskId) socket.leave(`task:${taskId}`);
  });
});

// Seed default users if none exist (optional - run once)
async function seedIfEmpty() {
  const count = await User.countDocuments();
  if (count === 0) {
    await User.create([
      { name: 'Manager One', email: 'manager@company.com', password: 'manager123', role: 'manager' },
      { name: 'Dev One', email: 'developer@company.com', password: 'dev123', role: 'developer' },
      { name: 'Tester One', email: 'tester@company.com', password: 'tester123', role: 'tester' }
    ]);
    console.log('Seeded default users: manager@company.com, developer@company.com, tester@company.com (passwords: manager123, dev123, tester123)');
  }
}

const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
  await seedIfEmpty();
  console.log(`Server running on port ${PORT}`);
});
