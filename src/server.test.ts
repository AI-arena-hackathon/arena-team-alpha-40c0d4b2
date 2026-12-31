import request from 'supertest';
import { app } from './server';

describe('Server', () => {
  test('GET /health should return ok', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.timestamp).toBeDefined();
  });

  test('POST /api/check should require text', async () => {
    const response = await request(app).post('/api/check').send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Text is required');
  });

  test('POST /api/check should return check result', async () => {
    const response = await request(app)
      .post('/api/check')
      .send({ text: 'The p-value was significant.', discipline: 'statistics' });

    expect(response.status).toBe(200);
    expect(response.body.originalText).toBe('The p-value was significant.');
    expect(response.body.correctedText).toBeDefined();
    expect(response.body.issues).toBeDefined();
    expect(response.body.complianceScore).toBeDefined();
    expect(response.body.suggestions).toBeDefined();
  });

  test('POST /api/export should require result and journalId', async () => {
    const response = await request(app).post('/api/export').send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('required');
  });

  test('GET /api/journals should return journals', async () => {
    const response = await request(app).get('/api/journals');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });

  test('GET /api/journals should filter by discipline', async () => {
    const response = await request(app).get('/api/journals?discipline=medicine');
    expect(response.status).toBe(200);
    expect(response.body.every((j: any) => j.discipline === 'medicine')).toBe(true);
  });

  test('GET /api/disciplines should return disciplines', async () => {
    const response = await request(app).get('/api/disciplines');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toContain('statistics');
  });

  test('POST /api/log-usage should log usage', async () => {
    const response = await request(app)
      .post('/api/log-usage')
      .send({
        timestamp: new Date().toISOString(),
        discipline: 'statistics',
        wordCount: 50,
        issuesFound: 2,
        correctionsApplied: 1,
        humanReviewRequested: false
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('POST /api/human-review should request review', async () => {
    const checkResponse = await request(app)
      .post('/api/check')
      .send({ text: 'The p-value was significant.', discipline: 'statistics' });

    const response = await request(app)
      .post('/api/human-review')
      .send({ result: checkResponse.body, userId: 'test-user' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.log.humanReviewRequested).toBe(true);
    expect(response.body.log.userId).toBe('test-user');
  });
});