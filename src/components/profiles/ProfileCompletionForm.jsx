'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import StepPersonalInfo from './steps/StepPersonalInfo';
import StepRoleSpecific from './steps/StepRoleSpecific';
import StepDocumentsUpload from './steps/StepDocumentsUpload';
import StepReviewSubmit from './steps/StepReviewSubmit';
import ProgressTracker from './steps/ProgressTracker';

const TOTAL_STEPS = 4; // 0 - 3

export default function ProfileCompletionForm({ user }) {
    const router = useRouter();

    /**
     * 🔒 Clamp backend profileStage to UI-safe range
     * Prevents invisible step bug forever
     */
    const initialStep = Math.min(
        user.profileStage ?? 0,
        TOTAL_STEPS - 1
    );

    const [currentStep, setCurrentStep] = useState(initialStep);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    /**
     * Editable until APPROVED
     */
    const isLocked = user.verificationStatus === 'APPROVED' || (user.verificationStatus === 'PENDING' && user.profileStage === 4);

    const [formData, setFormData] = useState({
        firstName: user.profile?.firstName || '',
        lastName: user.profile?.lastName || '',
        phone: user.profile?.phone || '',
        roleSpecific: user.profile?.roleSpecific || {},
        documents: user.profile?.documents || [],
    });

    /**
     * Progress derived from backend truth
     * NOT navigation state
     */
    const progressPct = Math.min(
        user.profileCompletionPct || 0,
        100
    );

    const nextStep = () =>
        setCurrentStep((prev) => Math.min(prev + 1, TOTAL_STEPS - 1));

    const prevStep = () =>
        setCurrentStep((prev) => Math.max(prev - 1, 0));

    const updateFormData = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    /**
     * 🚫 Client no longer sends profileStage
     * Backend owns completion logic
     */
    const handleSubmit = async () => {
        setSubmitting(true);
        setError('');
        try {
            const res = await fetch('/api/user/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, submit: true }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Submission failed');

            router.push('/dashboard');
            router.refresh();
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (isLocked) {
        return (
            <div className="alert alert-info">
                {user.verificationStatus === 'APPROVED' ? 'Your profile has been verified.' : 'Your profile is under review.'}
            </div>
        );
    }

    return (
        <div className="profile-completion-form container py-4">
            <ProgressTracker progress={progressPct} />
            {error && <p className="alert alert-danger mt-3" role="alert">{error}</p>}

            <div className="form-steps mt-4">
                {currentStep === 0 && (
                    <StepPersonalInfo
                        data={formData}
                        updateData={updateFormData}
                        nextStep={nextStep}
                    />
                )}

                {currentStep === 1 && (
                    <StepRoleSpecific
                        role={user.requestedRole}
                        data={formData.roleSpecific}
                        updateData={(val) => updateFormData('roleSpecific', val)}
                        nextStep={nextStep}
                        prevStep={prevStep}
                    />
                )}

                {currentStep === 2 && (
                    <StepDocumentsUpload
                        documents={formData.documents}
                        updateData={(docs) => updateFormData('documents', docs)}
                        nextStep={nextStep}
                        prevStep={prevStep}
                    />
                )}

                {currentStep === 3 && (
                    <StepReviewSubmit
                        data={formData}
                        prevStep={prevStep}
                        handleSubmit={handleSubmit}
                        submitting={submitting}
                    />
                )}
            </div>
        </div>
    );
}
