import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { api, setupDB, teardownDB, signup, addMember, PDF, TXT } from './helpers.js';

before(setupDB);
after(teardownDB);

describe('auth', () => {
  test('signup creates user, workspace and admin membership', async () => {
    const s = await signup({ companyName: 'Acme Inc' });
    assert.equal(s.role, 'admin');
    assert.equal(s.workspace.name, 'Acme Inc');
    assert.ok(s.token);
    assert.equal(s.user.password, undefined);
  });

  test('signup rejects mismatched passwords and duplicate email', async () => {
    const bad = await api().post('/api/auth/signup').send({
      name: 'A', companyName: 'B', email: 'x@example.com', password: 'Password123', confirmPassword: 'nope',
    });
    assert.equal(bad.status, 422);
    const s = await signup();
    const dup = await api().post('/api/auth/signup').send({
      name: 'A', companyName: 'B', email: s.user.email, password: 'Password123', confirmPassword: 'Password123',
    });
    assert.equal(dup.status, 409);
  });

  test('login, me, and wrong password', async () => {
    const s = await signup();
    const wrong = await api().post('/api/auth/login').send({ email: s.user.email, password: 'Wrong12345' });
    assert.equal(wrong.status, 401);
    const ok = await api().post('/api/auth/login').send({ email: s.user.email.toUpperCase(), password: s.password, remember: true });
    assert.equal(ok.status, 200);
    const me = await api().get('/api/auth/me').set({ Authorization: `Bearer ${ok.body.data.token}` });
    assert.equal(me.body.data.user.email, s.user.email);
    assert.equal((await api().get('/api/auth/me')).status, 401);
  });

  test('forgot + reset password flow', async () => {
    const s = await signup();
    const f = await api().post('/api/auth/forgot-password').send({ email: s.user.email });
    const token = f.body.devResetUrl.split('/').pop();
    const r = await api().post(`/api/auth/reset-password/${token}`).send({ password: 'NewPass123', confirmPassword: 'NewPass123' });
    assert.equal(r.status, 200);
    assert.equal((await api().get('/api/auth/me').set(s.auth)).status, 401, 'old token is revoked');
    const login = await api().post('/api/auth/login').send({ email: s.user.email, password: 'NewPass123' });
    assert.equal(login.status, 200);
    const reuse = await api().post(`/api/auth/reset-password/${token}`).send({ password: 'Other1234', confirmPassword: 'Other1234' });
    assert.equal(reuse.status, 400);
  });
});

describe('workspace isolation', () => {
  test('a workspace cannot see or touch another workspace’s data', async () => {
    const a = await signup();
    const b = await signup();

    const up = await api().post('/api/documents').set(a.auth).attach('files', PDF, 'secret.pdf');
    assert.equal(up.status, 201);
    const docId = up.body.data[0]._id;
    const folder = await api().post('/api/folders').set(a.auth).send({ name: 'Private' });
    const article = await api().post('/api/articles').set(a.auth).send({ title: 'T', category: 'C', content: 'X', status: 'published' });

    assert.equal((await api().get(`/api/documents/${docId}`).set(b.auth)).status, 404);
    assert.equal((await api().get(`/api/documents/${docId}/download`).set(b.auth)).status, 404);
    assert.equal((await api().delete(`/api/documents/${docId}`).set(b.auth)).status, 404);
    assert.equal((await api().get(`/api/folders/${folder.body.data._id}`).set(b.auth)).status, 404);
    assert.equal((await api().get(`/api/articles/${article.body.data._id}`).set(b.auth)).status, 404);
    assert.equal((await api().get('/api/documents').set(b.auth)).body.data.length, 0);

    // B can't move its own document into A's folder
    const bDoc = await api().post('/api/documents').set(b.auth).attach('files', TXT, 'b.txt');
    const move = await api().patch(`/api/documents/${bDoc.body.data[0]._id}/move`).set(b.auth).send({ folderId: folder.body.data._id });
    assert.equal(move.status, 400);

    const search = await api().get('/api/search?q=secret').set(b.auth);
    assert.equal(search.body.data.documents.length, 0);
  });
});

describe('documents', () => {
  test('upload, list, filter, search, rename, view, download, delete', async () => {
    const a = await signup();
    const up = await api().post('/api/documents').set(a.auth)
      .attach('files', PDF, 'Report Q1.pdf')
      .attach('files', TXT, 'notes.txt');
    assert.equal(up.status, 201);
    assert.equal(up.body.data.length, 2);

    const pdfOnly = await api().get('/api/documents?type=pdf').set(a.auth);
    assert.equal(pdfOnly.body.data.length, 1);
    const search = await api().get('/api/documents?q=report').set(a.auth);
    assert.equal(search.body.data.length, 1);

    const txt = up.body.data.find((d) => d.fileType === 'txt');
    const renamed = await api().patch(`/api/documents/${txt._id}`).set(a.auth).send({ name: 'Handbook notes' });
    assert.equal(renamed.body.data.name, 'Handbook notes');

    const preview = await api().get(`/api/documents/${txt._id}/preview`).set(a.auth);
    assert.equal(preview.body.data.kind, 'text');
    assert.match(preview.body.data.text, /Welcome/);

    const dl = await api().get(`/api/documents/${txt._id}/download`).set(a.auth);
    assert.equal(dl.status, 200);
    assert.match(dl.headers['content-disposition'], /attachment; filename="Handbook notes.txt"/);

    assert.equal((await api().delete(`/api/documents/${txt._id}`).set(a.auth)).status, 200);
    assert.equal((await api().get(`/api/documents/${txt._id}`).set(a.auth)).status, 404);
  });

  test('rejects wrong types and spoofed content', async () => {
    const a = await signup();
    const exe = await api().post('/api/documents').set(a.auth).attach('files', Buffer.from('MZ...'), 'virus.exe');
    assert.equal(exe.status, 400);
    const fake = await api().post('/api/documents').set(a.auth)
      .attach('files', Buffer.from('not a pdf'), { filename: 'fake.pdf', contentType: 'application/pdf' });
    assert.equal(fake.status, 400);
    assert.match(fake.body.message, /does not match/);
    assert.equal((await api().get('/api/documents').set(a.auth)).body.data.length, 0);
  });

  test('employees can only modify their own documents', async () => {
    const admin = await signup();
    const emp = await addMember(admin, 'employee');
    const adminDoc = await api().post('/api/documents').set(admin.auth).attach('files', TXT, 'admin.txt');
    const id = adminDoc.body.data[0]._id;
    assert.equal((await api().delete(`/api/documents/${id}`).set(emp.auth)).status, 403);
    const own = await api().post('/api/documents').set(emp.auth).attach('files', TXT, 'mine.txt');
    assert.equal((await api().delete(`/api/documents/${own.body.data[0]._id}`).set(emp.auth)).status, 200);
  });
});

describe('folders', () => {
  test('create, move docs, list counts, delete moves docs to root', async () => {
    const a = await signup();
    const f = await api().post('/api/folders').set(a.auth).send({ name: 'HR' });
    assert.equal(f.status, 201);
    const dup = await api().post('/api/folders').set(a.auth).send({ name: 'hr' });
    assert.equal(dup.status, 409);

    const up = await api().post('/api/documents').set(a.auth).field('folderId', f.body.data._id).attach('files', TXT, 'policy.txt');
    assert.equal(up.body.data[0].folderId.name, 'HR');

    const list = await api().get('/api/folders').set(a.auth);
    assert.equal(list.body.data[0].documentCount, 1);
    const inFolder = await api().get(`/api/documents?folderId=${f.body.data._id}`).set(a.auth);
    assert.equal(inFolder.body.data.length, 1);

    await api().delete(`/api/folders/${f.body.data._id}`).set(a.auth).expect(200);
    const root = await api().get('/api/documents?folderId=root').set(a.auth);
    assert.equal(root.body.data.length, 1);
  });

  test('employees cannot create folders', async () => {
    const admin = await signup();
    const emp = await addMember(admin, 'employee');
    assert.equal((await api().post('/api/folders').set(emp.auth).send({ name: 'X' })).status, 403);
  });
});

describe('knowledge base', () => {
  test('editors manage articles, employees see only published', async () => {
    const admin = await signup();
    const manager = await addMember(admin, 'manager');
    const emp = await addMember(admin, 'employee');

    const draft = await api().post('/api/articles').set(manager.auth)
      .send({ title: 'Onboarding guide', category: 'HR', content: 'Day one...', tags: 'onboarding, HR' });
    assert.equal(draft.status, 201);
    assert.deepEqual(draft.body.data.tags, ['onboarding', 'hr']);
    assert.equal(draft.body.data.status, 'draft');

    assert.equal((await api().post('/api/articles').set(emp.auth).send({ title: 'x', category: 'y', content: 'z' })).status, 403);
    assert.equal((await api().get(`/api/articles/${draft.body.data._id}`).set(emp.auth)).status, 404);
    assert.equal((await api().get('/api/articles').set(emp.auth)).body.data.length, 0);

    await api().patch(`/api/articles/${draft.body.data._id}/publish`).set(admin.auth).send({ published: true }).expect(200);
    const visible = await api().get('/api/articles?q=onboarding&category=HR').set(emp.auth);
    assert.equal(visible.body.data.length, 1);
    const cats = await api().get('/api/articles/categories').set(emp.auth);
    assert.deepEqual(cats.body.data, ['HR']);

    const upd = await api().patch(`/api/articles/${draft.body.data._id}`).set(manager.auth).send({ title: 'Onboarding v2' });
    assert.equal(upd.body.data.title, 'Onboarding v2');
    await api().delete(`/api/articles/${draft.body.data._id}`).set(admin.auth).expect(200);
  });
});

describe('team management', () => {
  test('invite, accept, roles, deactivate, remove', async () => {
    const admin = await signup();
    const inv = await api().post('/api/members/invitations').set(admin.auth).send({ email: 'new.hire@example.com', role: 'manager' });
    assert.equal(inv.status, 201);
    const token = inv.body.data.inviteUrl.split('/').pop();

    const info = await api().get(`/api/auth/invitations/${token}`);
    assert.equal(info.body.data.workspace.name, admin.workspace.name);
    const accepted = await api().post(`/api/auth/invitations/${token}/accept`)
      .send({ name: 'New Hire', password: 'Password123', confirmPassword: 'Password123' });
    assert.equal(accepted.status, 201);
    assert.equal(accepted.body.data.role, 'manager');
    assert.equal(accepted.body.data.workspace._id, admin.workspace._id);
    assert.equal((await api().get(`/api/auth/invitations/${token}`)).status, 400, 'invitation is single-use');

    const members = await api().get('/api/members').set(admin.auth);
    assert.equal(members.body.data.length, 2);
    const hire = members.body.data.find((m) => m.user.email === 'new.hire@example.com');
    const hireAuth = { Authorization: `Bearer ${accepted.body.data.token}` };

    assert.equal((await api().patch(`/api/members/${hire._id}/role`).set(hireAuth).send({ role: 'admin' })).status, 403);
    await api().patch(`/api/members/${hire._id}/role`).set(admin.auth).send({ role: 'employee' }).expect(200);

    const self = members.body.data.find((m) => m.isOwner);
    assert.equal((await api().patch(`/api/members/${self._id}/status`).set(admin.auth).send({ status: 'inactive' })).status, 400);

    await api().patch(`/api/members/${hire._id}/status`).set(admin.auth).send({ status: 'inactive' }).expect(200);
    assert.equal((await api().get('/api/dashboard').set(hireAuth)).status, 403);
    const login = await api().post('/api/auth/login').send({ email: 'new.hire@example.com', password: 'Password123' });
    assert.equal(login.status, 403);

    await api().delete(`/api/members/${hire._id}`).set(admin.auth).expect(200);
    assert.equal((await api().get('/api/members').set(admin.auth)).body.data.length, 1);
  });
});

describe('dashboard, activity, settings', () => {
  test('dashboard stats and activity feed reflect real actions', async () => {
    const a = await signup();
    await api().post('/api/folders').set(a.auth).send({ name: 'Docs' });
    await api().post('/api/documents').set(a.auth).attach('files', PDF, 'a.pdf');
    await api().post('/api/articles').set(a.auth).send({ title: 'T', category: 'C', content: 'X' });

    const d = await api().get('/api/dashboard').set(a.auth);
    assert.equal(d.body.data.stats.documents, 1);
    assert.equal(d.body.data.stats.folders, 1);
    assert.equal(d.body.data.stats.articles, 1);
    assert.equal(d.body.data.stats.members, 1);
    assert.equal(d.body.data.recentDocuments.length, 1);

    const act = await api().get('/api/activities').set(a.auth);
    const actions = act.body.data.map((x) => x.action);
    assert.ok(actions.includes('document.uploaded'));
    assert.ok(actions.includes('folder.created'));
    assert.ok(actions.includes('article.created'));
    const docOnly = await api().get('/api/activities?type=document').set(a.auth);
    assert.ok(docOnly.body.data.every((x) => x.action.startsWith('document.')));
  });

  test('workspace and profile updates, password change', async () => {
    const a = await signup();
    const w = await api().patch('/api/workspace').set(a.auth).send({ name: 'Renamed Co', description: 'We build things' });
    assert.equal(w.body.data.name, 'Renamed Co');
    const p = await api().patch('/api/profile').set(a.auth).send({ name: 'New Name' });
    assert.equal(p.body.data.name, 'New Name');

    const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f80f0000010101005bd2a8d80000000049454e44ae426082', 'hex');
    const logo = await api().put('/api/workspace/logo').set(a.auth).attach('logo', png, 'logo.png');
    assert.equal(logo.status, 200);
    assert.match(logo.body.data.logo, /^\/uploads\/images\//);
    await api().get(logo.body.data.logo).expect(200);

    const cp = await api().put('/api/profile/password').set(a.auth)
      .send({ currentPassword: a.password, newPassword: 'Changed123', confirmPassword: 'Changed123' });
    assert.equal(cp.status, 200);
    await api().get('/api/auth/me').set({ Authorization: `Bearer ${cp.body.data.token}` }).expect(200);
  });

  test('employees cannot change workspace settings', async () => {
    const admin = await signup();
    const emp = await addMember(admin, 'employee');
    assert.equal((await api().patch('/api/workspace').set(emp.auth).send({ name: 'Hacked' })).status, 403);
  });
});
