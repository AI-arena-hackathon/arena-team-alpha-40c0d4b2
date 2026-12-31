import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { TranslationService } from './services/translation-service';
import { CheckResult, UsageLog } from './types';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

const translationService = new TranslationService({
  enableHumanReview: true
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/check', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { text, discipline } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text is required and must be a string' });
    }

    const result = await translationService.checkAbstract(text, discipline);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

app.post('/api/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { result, journalId } = req.body;

    if (!result || !journalId) {
      return res.status(400).json({ error: 'Result and journalId are required' });
    }

    const exportResult = await translationService.exportToJournal(result, journalId);
    res.json(exportResult);
  } catch (error) {
    next(error);
  }
});

app.get('/api/journals', (req: Request, res: Response) => {
  const { discipline } = req.query;
  const journals = translationService.getAvailableJournals(discipline as string);
  res.json(journals);
});

app.get('/api/disciplines', (_req: Request, res: Response) => {
  const disciplines = translationService.getGlossaryDisciplines();
  res.json(disciplines);
});

app.post('/api/log-usage', (req: Request, res: Response) => {
  try {
    const log: UsageLog = req.body;
    translationService.logUsage(log);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to log usage' });
  }
});

app.post('/api/human-review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { result, userId } = req.body;

    if (!result) {
      return res.status(400).json({ error: 'Result is required' });
    }

    const log = translationService.requestHumanReview(result, userId);
    res.json({ success: true, log });
  } catch (error) {
    next(error);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Academic Translation Studio server running on port ${PORT}`);
  });
}

export { app, translationService };