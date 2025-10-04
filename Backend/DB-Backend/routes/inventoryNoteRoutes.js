
import express from 'express';
import {
  getAll,
  save,
  del,
  markRead,
  markAllRead,
} from '../controllers/importantNoteInventoryController.js';

const router = express.Router();

router.get('/all', getAll);                
router.post('/save', save);                 
router.delete('/delete/:id', del);          
router.put('/mark-read/:id', markRead);     
router.put('/mark-all-read', markAllRead);  

export default router;
