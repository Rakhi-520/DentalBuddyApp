
import express from 'express';
import {
  saveNote, getSavedNotes, getNoteByPage, deleteNote, updateNote,
  markRead, markAllRead
} from '../controllers/importantNotePRController.js';

const router = express.Router();

router.post('/save', saveNote);
router.get('/saved/:page', getSavedNotes);
router.get('/active/:page', getNoteByPage);
router.delete('/delete/:id', deleteNote);
router.put('/edit/:id', updateNote);
router.put('/mark-read/:id', markRead);
router.put('/mark-all-read/:page', markAllRead);

export default router;
