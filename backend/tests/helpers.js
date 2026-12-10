process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/teambrain_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-that-is-long-enough-for-testing-1234567890';

const { default: mongoose } = await import('mongoose');
const { default: request } = await import('supertest');
const { connectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');

export const app = createApp();
export const api = () => request(app);

export async function setupDB() {
  await connectDB(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

export async function teardownDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

let counter = 0;
export async function signup(overrides = {}) {
  counter += 1;
  const body = {
    name: `User ${counter}`,
    companyName: `Company ${counter}`,
    email: `user${counter}-${Date.now()}@example.com`,
    password: 'Password123',
    confirmPassword: 'Password123',
    ...overrides,
  };
  const res = await api().post('/api/auth/signup').send(body);
  if (res.status !== 201) throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { ...res.body.data, password: body.password, auth: { Authorization: `Bearer ${res.body.data.token}` } };
}

export async function addMember(admin, role, overrides = {}) {
  counter += 1;
  const body = { name: `Member ${counter}`, email: `member${counter}-${Date.now()}@example.com`, password: 'Password123', role, ...overrides };
  const res = await api().post('/api/members').set(admin.auth).send(body);
  if (res.status !== 201) throw new Error(`add member failed: ${res.status} ${JSON.stringify(res.body)}`);
  const login = await api().post('/api/auth/login').send({ email: body.email, password: body.password });
  return { ...login.body.data, memberId: res.body.data._id, email: body.email, auth: { Authorization: `Bearer ${login.body.data.token}` } };
}

export const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
export const TXT = Buffer.from('Company handbook\nWelcome to the team.\n');
