'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  getOnboardingStatus,
  OnboardingData,
  InitializeOnboardingPayload,
  UpdateBasicDetailsPayload,
  UpdateProcessingDetailsPayload,
} from '@/lib/services/user/onboarding';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { toast } from 'sonner';
import { StepIndicator } from './components/step-indicator';
import { Step1KycType } from './components/step-1-kyc-type';
import { Step2BasicDetails } from './components/step-2-basic-details';
import { Step3ProcessingDetails } from './components/step-3-processing-details';
import { Step4Directors } from './components/step-4-directors';
import { Step5VideoKyc } from './components/step-5-video-kyc';
import { Step6Agreement } from './components/step-6-agreement';
import { StepCompleted } from './components/step-completed';

const COMPLETED_STATUSES = [
  'agreement_received',
  'rate_assigned',
  'rate_accepted',
  'approved',
];

/**
 * Same resume mapping as the old onboarding page (backend profileStep / kycStatus).
 * profileStep: 0=not started, 1=basic done, 2=processing done, 3=directors done, 4=video done
 */
function getResumeUiStep(data: OnboardingData): number {
  const profileStep = data.user?.profileStep ?? 0;
  const kycStatus = data.user?.kycStatus;
  const onboarding = data.onboarding;
  const signedAgreement = onboarding?.signedAgreement;
  const type = data.kycType || onboarding?.kycType;
  const needsDirectorsStep = Boolean(type && type !== 'individual');

  if (!onboarding) return 1;
  if (
    COMPLETED_STATUSES.includes(kycStatus) ||
    (kycStatus === 'pending_for_approval' && signedAgreement)
  ) {
    return needsDirectorsStep ? 7 : 6;
  }
  if (kycStatus === 'pending_for_approval' && !signedAgreement) {
    return needsDirectorsStep ? 6 : 5;
  }
  if (profileStep === 0) return 1;
  if (profileStep >= 1 && profileStep < 4) return profileStep + 1;
  if (profileStep >= 4) return needsDirectorsStep ? 6 : 5;
  return profileStep + 1;
}

/**
 * Merchant onboarding — one stage per view (next/prev), same backend APIs.
 */
export default function OnboardingPage() {
  const router = useRouter();
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [, setKycType] = useState<InitializeOnboardingPayload['kycType'] | null>(null);

  const shouldShowDirectorsStep = useMemo(() => {
    const type = onboardingData?.kycType || onboardingData?.onboarding?.kycType;
    return Boolean(type && type !== 'individual');
  }, [onboardingData]);

  /** Backend floor — cannot navigate below this (same forward-only concept as old flow). */
  const lockedStep = useMemo(
    () => (onboardingData ? getResumeUiStep(onboardingData) : 1),
    [onboardingData],
  );

  const steps = useMemo(() => {
    const base = [
      { number: 1, title: 'Entity Choice', subtitle: 'Pick how you operate' },
      { number: 2, title: 'Identity Sheet', subtitle: 'Contacts and documents' },
      { number: 3, title: 'Payment Profile', subtitle: 'How you take payments' },
    ];

    if (shouldShowDirectorsStep) {
      base.push(
        { number: 4, title: 'Key People', subtitle: 'Directors and paperwork' },
        { number: 5, title: 'Live Verify', subtitle: 'Short video check' },
        { number: 6, title: 'Final Seal', subtitle: 'Review and sign' },
        { number: 7, title: 'All Set', subtitle: 'Application received' },
      );
    } else {
      base.push(
        { number: 4, title: 'Live Verify', subtitle: 'Short video check' },
        { number: 5, title: 'Final Seal', subtitle: 'Review and sign' },
        { number: 6, title: 'All Set', subtitle: 'Application received' },
      );
    }

    return base;
  }, [shouldShowDirectorsStep]);

  useEffect(() => {
    const fetchOnboarding = async () => {
      setLoading(true);
      try {
        const response = await getOnboardingStatus();
        handleApiResponse(response, {
          onSuccess: (data) => {
            if (!(data && data.success && data.data)) return;
            setOnboardingData(data.data);
            setCurrentStep(getResumeUiStep(data.data));

            if (data.data.user?.entityType) {
              setKycType(data.data.user.entityType as InitializeOnboardingPayload['kycType']);
            }
          },
          onError: (errorMessage) => {
            console.error('Failed to fetch onboarding status:', errorMessage);
          },
        });
      } catch (error) {
        console.error('Onboarding fetch error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOnboarding();
  }, []);

  const refreshOnboarding = async () => {
    const response = await getOnboardingStatus();
    handleApiResponse(response, {
      onSuccess: (data) => {
        if (data && data.success && data.data) setOnboardingData(data.data);
      },
    });
  };

  const handleKycTypeUpdate = async (data: InitializeOnboardingPayload) => {
    setKycType(data.kycType);
    setOnboardingData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        onboarding: prev.onboarding
          ? { ...prev.onboarding, kycType: data.kycType }
          : prev.onboarding,
        kycType: data.kycType,
        user: {
          ...prev.user,
          profileStep: 1,
          entityType: data.kycType,
        },
      };
    });
    try {
      const response = await getOnboardingStatus();
      handleApiResponse(response, {
        onSuccess: (responseData) => {
          if (responseData && responseData.success && responseData.data) {
            setOnboardingData(responseData.data);
            setCurrentStep(2);
          }
        },
      });
    } catch (error) {
      console.error('Failed to refresh onboarding data:', error);
      setCurrentStep(2);
    }
  };

  const handleBasicDetailsUpdate = (_data: UpdateBasicDetailsPayload) => {
    if (!onboardingData) return;
    setOnboardingData({
      ...onboardingData,
      user: { ...onboardingData.user, profileStep: 2 },
    });
  };

  const handleProcessingDetailsUpdate = (_data: UpdateProcessingDetailsPayload) => {
    if (!onboardingData) return;
    setOnboardingData({
      ...onboardingData,
      user: { ...onboardingData.user, profileStep: 3 },
    });
  };

  const handleVideoKycUpdate = async () => {
    try {
      const response = await getOnboardingStatus();
      handleApiResponse(response, {
        onSuccess: (responseData) => {
          if (!(responseData && responseData.success && responseData.data)) return;
          setOnboardingData(responseData.data);
          const type =
            responseData.data?.kycType || responseData.data?.onboarding?.kycType;
          const needsDirectorsStep = Boolean(type && type !== 'individual');
          setCurrentStep(needsDirectorsStep ? 6 : 5);
        },
      });
    } catch (error) {
      console.error('Failed to refresh onboarding data:', error);
      setCurrentStep(shouldShowDirectorsStep ? 6 : 5);
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    // Step 1 Previous → leave flow (same as old)
    if (currentStep <= 1) {
      router.push('/dashboard');
      return;
    }
    // Do not go behind backend progress (profileStep / kycStatus) — same concept as old resume lock
    if (currentStep <= lockedStep) {
      toast.message('This stage is already saved. Continue forward from here.');
      return;
    }
    setCurrentStep(currentStep - 1);
  };

  const renderStage = () => {
    if (!onboardingData && currentStep !== 1) {
      return (
        <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
          Preparing this stage...
        </div>
      );
    }

    if (currentStep === 1) {
      return (
        <Step1KycType onNext={handleNext} onBack={handleBack} onUpdate={handleKycTypeUpdate} />
      );
    }
    if (!onboardingData) return null;

    if (currentStep === 2) {
      return (
        <Step2BasicDetails
          onboardingData={onboardingData}
          onNext={handleNext}
          onBack={handleBack}
          onUpdate={handleBasicDetailsUpdate}
        />
      );
    }
    if (currentStep === 3) {
      return (
        <Step3ProcessingDetails
          onboardingData={onboardingData}
          onNext={handleNext}
          onBack={handleBack}
          onUpdate={handleProcessingDetailsUpdate}
        />
      );
    }
    if (currentStep === 4 && shouldShowDirectorsStep) {
      return (
        <Step4Directors
          onboardingData={onboardingData}
          onNext={handleNext}
          onBack={handleBack}
          onUpdate={() => undefined}
        />
      );
    }
    if (
      (currentStep === 4 && !shouldShowDirectorsStep) ||
      (currentStep === 5 && shouldShowDirectorsStep)
    ) {
      return (
        <Step5VideoKyc
          onboardingData={onboardingData}
          onNext={handleNext}
          onBack={handleBack}
          onUpdate={handleVideoKycUpdate}
        />
      );
    }
    if (
      (currentStep === 5 && !shouldShowDirectorsStep) ||
      (currentStep === 6 && shouldShowDirectorsStep)
    ) {
      return (
        <Step6Agreement
          onboardingData={onboardingData}
          onNext={handleNext}
          onBack={handleBack}
          onUpdate={() => undefined}
        />
      );
    }
    if (
      (currentStep === 6 && !shouldShowDirectorsStep) ||
      (currentStep === 7 && shouldShowDirectorsStep)
    ) {
      return <StepCompleted onboardingData={onboardingData} onRefresh={refreshOnboarding} />;
    }

    return (
      <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
        Stage {currentStep} is not available.
      </div>
    );
  };

  if (loading) {
    return (
      <Fragment>
        <Container>
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin text-sky-500" />
            Loading verification...
          </div>
        </Container>
      </Fragment>
    );
  }

  return (
    <Fragment>
      <Container>
        <div className="mb-4 overflow-hidden rounded-2xl border border-sky-100 bg-[linear-gradient(135deg,#f0f9ff_0%,#ffffff_52%,#ecfeff_100%)] px-5 py-5 dark:border-sky-900/40 dark:bg-[linear-gradient(135deg,#0c1929_0%,#0f172a_55%,#083344_100%)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-300">
            Verification
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
            Account Activation
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            Complete one stage at a time. Progress saves as you move next or previous.
          </p>
        </div>
      </Container>

      <Container className="pb-8">
        <div className="mx-auto max-w-3xl space-y-4">
          <StepIndicator steps={steps} currentStep={currentStep} />
          <div key={currentStep} className="animate-in fade-in-0 slide-in-from-right-2 duration-200">
            {renderStage()}
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
