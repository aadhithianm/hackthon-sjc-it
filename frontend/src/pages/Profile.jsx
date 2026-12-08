import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/apiServices';
import { Badge } from '../components/common';
import { User, Mail, Phone, Droplets, MapPin, Shield, Camera, Loader2, Upload, FileText, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [uploading, setUploading] = useState(false);

  const handleDocumentUpload = async (e, docType) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only PDF, JPG, and PNG files are allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('documentType', docType);
      const response = await userService.uploadDocument(formData);
      updateUser({ documents: response.data.data.documents });
      toast.success('Document uploaded successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const infoItems = [
    { icon: Mail, label: 'Email', value: user?.email },
    { icon: Phone, label: 'Phone', value: user?.phone },
    { icon: Droplets, label: 'Blood Group', value: user?.bloodGroup || 'Not set' },
    { icon: Shield, label: 'Role', value: user?.role },
    { icon: MapPin, label: 'Location', value: user?.location?.address || 'Not set' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>

      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
      >
        {/* Header banner */}
        <div className="h-32 bg-gradient-to-r from-red-600 to-rose-700 relative">
          <div className="absolute -bottom-12 left-6">
            <div className="w-24 h-24 rounded-2xl bg-white dark:bg-slate-900 border-4 border-white dark:border-slate-900 flex items-center justify-center shadow-lg">
              <span className="text-3xl font-bold text-red-600">
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-16 pb-6 px-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={user?.verificationStatus === 'approved' ? 'approved' : 'pending'}>
                  {user?.verificationStatus}
                </Badge>
                <Badge variant="default">{user?.role}</Badge>
              </div>
            </div>
            {user?.role === 'donor' && (
              <div className="text-right">
                <p className="text-sm text-slate-500">Reliability</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{user?.reliabilityScore || 100}%</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Info */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Information</h3>
        <div className="space-y-4">
          {infoItems.map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
                <item.icon className="w-5 h-5 text-slate-500" />
              </div>
              <div>
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white capitalize">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Documents */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Documents</h3>

        {user?.documents?.length > 0 ? (
          <div className="space-y-3 mb-4">
            {user.documents.map((doc, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <FileText className="w-5 h-5 text-slate-500" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white capitalize">
                    {doc.type?.replace(/_/g, ' ')}
                  </p>
                </div>
                <Badge variant={doc.status === 'approved' ? 'approved' : doc.status === 'rejected' ? 'rejected' : 'pending'}>
                  {doc.status}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 mb-4">No documents uploaded yet.</p>
        )}

        {/* Upload section */}
        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center">
          <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-500 mb-3">Upload a verification document</p>
          <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm font-medium cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Choose File
            <input
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                const docType = user?.role === 'donor' ? 'medical_certificate' : user?.role === 'hospital' ? 'license' : 'hospital_document';
                handleDocumentUpload(e, docType);
              }}
            />
          </label>
          <p className="text-xs text-slate-400 mt-2">PDF, JPG, PNG up to 5MB</p>
        </div>
      </div>

      {/* Donor stats */}
      {user?.role === 'donor' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Donation Stats</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{user?.totalDonations || 0}</p>
              <p className="text-sm text-slate-500">Total Donations</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{user?.reliabilityScore || 100}%</p>
              <p className="text-sm text-slate-500">Reliability Score</p>
            </div>
          </div>
          {user?.lastDonationDate && (
            <p className="text-sm text-slate-500 mt-4">
              Last donation: {new Date(user.lastDonationDate).toLocaleDateString()}
            </p>
          )}
          {user?.nextEligibleDate && new Date(user.nextEligibleDate) > new Date() && (
            <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Next eligible: {new Date(user.nextEligibleDate).toLocaleDateString()} (90-day cooldown)
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Profile;
