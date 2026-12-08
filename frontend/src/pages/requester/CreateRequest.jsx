import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { requestService } from '../../services/apiServices';
import { createRequestSchema, BLOOD_GROUP_OPTIONS } from '../../utils/validations';
import { Droplets, MapPin, Clock, AlertTriangle, Info, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const CreateRequest = () => {
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [location, setLocation] = useState(null);
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      urgency: 'normal',
      compatibilityMode: 'priority',
      unitsNeeded: 1,
    },
  });

  const getLocation = () => {
    setLocationLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            coordinates: [position.coords.longitude, position.coords.latitude],
            address: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
          });
          setLocationLoading(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationLoading(false);
          toast.error('Please enable location access');
        }
      );
    }
  };

  const handleSubmit = async (data) => {
    if (!location) {
      toast.error('Please set your location first');
      return;
    }

    setLoading(true);
    try {
      const response = await requestService.createRequest({
        ...data,
        location: {
          coordinates: location.coordinates,
          address: location.address,
        },
      });
      toast.success(response.data.message);
      navigate('/requester/track');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create Blood Request</h1>
        <p className="text-slate-500 mt-1">Fill in the details to find matching donors</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800"
      >
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
          {/* Blood group */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Blood Group Required *
            </label>
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUP_OPTIONS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => form.setValue('bloodGroup', bg)}
                  className={`py-3 rounded-xl border-2 font-bold text-lg transition-all ${
                    form.watch('bloodGroup') === bg
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-red-300'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
            {form.formState.errors.bloodGroup && (
              <p className="text-xs text-red-500 mt-1">{form.formState.errors.bloodGroup.message}</p>
            )}
          </div>

          {/* Units needed */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Units Needed
            </label>
            <select
              {...form.register('unitsNeeded', { valueAsNumber: true })}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
            >
              {[1,2,3,4,5,6,7,8,9,10].map(n => (
                <option key={n} value={n}>{n} unit{n > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          {/* Urgency */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Urgency Level *
            </label>
            <div className="grid grid-cols-3 gap-3">
              {['normal', 'urgent', 'critical'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => form.setValue('urgency', level)}
                  className={`py-3 rounded-xl border-2 font-medium text-sm capitalize transition-all ${
                    form.watch('urgency') === level
                      ? level === 'critical'
                        ? 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-600'
                        : level === 'urgent'
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-600'
                        : 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {level === 'critical' && <AlertTriangle className="w-4 h-4 inline mr-1" />}
                  {level === 'urgent' && <Clock className="w-4 h-4 inline mr-1" />}
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Compatibility mode */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Compatibility Mode
            </label>
            <select
              {...form.register('compatibilityMode')}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
            >
              <option value="exact">Exact match only</option>
              <option value="priority">Priority (exact first, then compatible)</option>
              <option value="compatible">Any compatible donor</option>
            </select>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Location *
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={getLocation}
                disabled={locationLoading}
                className="flex items-center gap-2 px-5 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm hover:border-red-300 transition-colors"
              >
                {locationLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4 text-red-500" />
                )}
                {location ? 'Update Location' : 'Get My Location'}
              </button>
              {location && (
                <div className="flex-1 px-4 py-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">📍 {location.address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Additional Notes
            </label>
            <textarea
              {...form.register('notes')}
              rows={3}
              placeholder="Any additional information..."
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm resize-none"
            />
          </div>

          {/* Info */}
          <div className="flex items-start gap-2 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl">
            <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-700 dark:text-blue-300">
              <p className="font-medium mb-1">How it works:</p>
              <p>Once created, nearby verified donors will be notified immediately. The first donor to accept will be matched with your request.</p>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-primary text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-lg"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Droplets className="w-5 h-5" /> Create Request
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default CreateRequest;
