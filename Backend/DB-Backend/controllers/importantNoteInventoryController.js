import ImportantNoteInventory from '../models/ImportantNoteInventory.js';

// GET all inventory notes
export const getAll = async (_req, res) => {
  try {
    const notes = await ImportantNoteInventory.find().sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// SAVE new inventory note
export const save = async (req, res) => {
  try {
    const newNote = new ImportantNoteInventory({
      message: req.body.message,
      author: req.body.author?.trim() || 'Anonymous',
    });

    const saved = await newNote.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE an inventory note
export const del = async (req, res) => {
  try {
    await ImportantNoteInventory.findByIdAndDelete(req.params.id);
    res.json({ message: 'Note deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markRead = async (req, res) => {
  try {
    const note = await ImportantNoteInventory.findByIdAndUpdate(
      req.params.id,
      { $set: { isRead: true } },
      { new: true }
    );
    if (!note) return res.status(404).json({ message: 'Not found' });
    res.json(note);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markAllRead = async (_req, res) => {
  try {
    const r = await ImportantNoteInventory.updateMany(
      { isRead: { $ne: true } },
      { $set: { isRead: true } }
    );
    res.json({ modifiedCount: r.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
