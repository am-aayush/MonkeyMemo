import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function AddTaskModal({ isOpen, onClose, onSubmit, listId, initialData }) {
  const defaultState = {
    title: '',
    notes: '',
    date: '',
    time: '12:00',
    place: '',
    priorityType: 'normal',
    earlyAlert: { type: 'none', customDateTime: '' },
    repeatConfig: { interval: 1, unit: 'none' }
  };

  const [formData, setFormData] = useState(defaultState);

  React.useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          title: initialData.title || '',
          notes: initialData.notes || '',
          date: initialData.date || '',
          time: initialData.time || '12:00',
          place: initialData.place || '',
          priorityType: initialData.priorityType || (initialData.isHighPriority ? 'high' : 'normal'),
          earlyAlert: initialData.earlyAlert || defaultState.earlyAlert,
          repeatConfig: initialData.repeatConfig || defaultState.repeatConfig
        });
      } else {
        setFormData(defaultState);
      }
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEarlyAlertChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      earlyAlert: { ...prev.earlyAlert, [name]: value }
    }));
  };

  const handleRepeatChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      repeatConfig: { ...prev.repeatConfig, [name]: value }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    // Construct the payload matching the schema
    const taskPayload = {
      title: formData.title.trim(),
      notes: formData.notes.trim(),
      date: formData.date,
      time: formData.time,
      place: formData.place,
      priorityType: formData.priorityType,
      earlyAlert: formData.earlyAlert,
      repeatConfig: formData.repeatConfig,
      listId: initialData ? initialData.listId : (listId || null),
      hasAlerted: false, // Reset alert status on edit
      hasEarlyAlerted: false // Reset early alert status on edit
    };

    onSubmit(taskPayload);
    
    // Reset form after submit
    setFormData(defaultState);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center items-center pointer-events-auto">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-apple-sidebar/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl w-125 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-3 border-b border-white/10">
          <h2 className="text-sm font-semibold text-white">{initialData ? 'Edit Task' : 'Add Task'}</h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer">
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 overflow-y-auto max-h-[70vh]">
          {/* Title */}
          <div>
            <input 
              type="text" 
              name="title"
              required
              placeholder="Task Title"
              value={formData.title}
              onChange={handleChange}
              className="w-full bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue placeholder-gray-500 border border-white/5"
              autoFocus
            />
          </div>

          {/* Notes */}
          <div>
            <textarea 
              name="notes"
              placeholder="Notes..."
              value={formData.notes}
              onChange={handleChange}
              rows="2"
              className="w-full bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue placeholder-gray-500 border border-white/5 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Date */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Date</label>
              <input 
                type="date" 
                name="date"
                required
                value={formData.date}
                onChange={handleChange}
                className="w-full bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5 color-scheme-dark"
                style={{ colorScheme: 'dark' }}
              />
            </div>
            {/* Time */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Time</label>
              <input 
                type="time" 
                name="time"
                required
                value={formData.time}
                onChange={handleChange}
                className="w-full bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5 color-scheme-dark"
                style={{ colorScheme: 'dark' }}
              />
            </div>
          </div>

          {/* Early Alert */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Early Alert</label>
            <div className="flex gap-2">
              <select 
                name="type" 
                value={formData.earlyAlert.type} 
                onChange={handleEarlyAlertChange}
                className="flex-1 bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5"
              >
                <option value="none">None</option>
                <option value="10m">10 minutes before</option>
                <option value="20m">20 minutes before</option>
                <option value="custom">Custom</option>
              </select>
              {formData.earlyAlert.type === 'custom' && (
                <input 
                  type="datetime-local" 
                  name="customDateTime"
                  value={formData.earlyAlert.customDateTime}
                  onChange={handleEarlyAlertChange}
                  className="flex-1 bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5 color-scheme-dark"
                  style={{ colorScheme: 'dark' }}
                />
              )}
            </div>
          </div>

          {/* Repeat */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Repeat</label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-300">Every</span>
              <input 
                type="number"
                name="interval"
                min="1"
                value={formData.repeatConfig.interval}
                onChange={handleRepeatChange}
                className="w-16 bg-[#1c1c1e] text-white rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5 text-center"
              />
              <select 
                name="unit" 
                value={formData.repeatConfig.unit} 
                onChange={handleRepeatChange}
                className="flex-1 bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5"
              >
                <option value="none">None</option>
                <option value="seconds">Seconds</option>
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
          </div>

          {/* Place */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Location</label>
            <input 
              type="text" 
              name="place"
              placeholder="e.g., Office, Home, Target"
              value={formData.place}
              onChange={handleChange}
              className="w-full bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue placeholder-gray-500 border border-white/5"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Priority</label>
            <select 
              name="priorityType" 
              value={formData.priorityType} 
              onChange={handleChange}
              className="w-full bg-[#1c1c1e] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-apple-blue border border-white/5"
            >
              <option value="normal">Normal</option>
              <option value="high">High Priority</option>
            </select>
          </div>

          {/* Submit Action */}
          <div className="mt-4 flex justify-end gap-3 pt-4 border-t border-white/10">
            <button 
              type="button" 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-apple-blue text-white rounded-lg hover:bg-blue-500 transition-colors shadow-lg shadow-blue-500/20 cursor-pointer"
            >
              {initialData ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
