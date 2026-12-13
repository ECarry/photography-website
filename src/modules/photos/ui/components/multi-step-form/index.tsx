"use client";

import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useUploadWizard } from "./hooks/use-upload-wizard";
import { STEP_CONFIG, type PhotoFormData } from "./types";
import { FirstStep } from "./steps/first-step";
import { SecondStep } from "./steps/second-step";
import { ThirdStep } from "./steps/third-step";
import { FourthStep } from "./steps/fourth-step";
import { ProgressBar } from "./components/progress-bar";
import { StepIndicator } from "./components/step-indicator";
import { SuccessScreen } from "./components/success-screen";

interface MultiStepFormProps {
  className?: string;
  onSubmit?: (data: PhotoFormData) => void;
}

const variants = {
  hidden: { opacity: 0, x: 50 },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -50 },
};

export default function MultiStepForm({
  className,
  onSubmit,
}: MultiStepFormProps) {
  const wizard = useUploadWizard(onSubmit);
  const { step, data, isComplete } = wizard;
  const stepProps = {
    initialData: data,
    isSubmitting: wizard.isSubmitting,
    onNext: wizard.onNext,
    onBack: wizard.onBack,
  };

  function renderStep() {
    switch (step) {
      case 0:
        return (
          <FirstStep
            {...stepProps}
            url={data.url || null}
            exif={data.exif ?? null}
            imageInfo={data.imageInfo}
            onUploadSuccess={wizard.onUploadSuccess}
            onReupload={wizard.onReupload}
          />
        );
      case 1:
        return <SecondStep {...stepProps} exif={data.exif ?? null} />;
      case 2:
        return (
          <ThirdStep {...stepProps} onAddressUpdate={wizard.onAddressUpdate} />
        );
      case 3:
        return <FourthStep {...stepProps} />;
    }
  }

  return (
    <div className={cn("mx-auto w-full", className)}>
      {!isComplete ? (
        <>
          <ProgressBar currentStep={step} totalSteps={STEP_CONFIG.length} />
          <StepIndicator steps={STEP_CONFIG} currentStep={step} />

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={variants}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 sm:mb-6">
                <h2 className="text-lg font-medium sm:text-xl">
                  {STEP_CONFIG[step].title}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {STEP_CONFIG[step].description}
                </p>
              </div>

              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </>
      ) : (
        <SuccessScreen onReset={wizard.onReset} />
      )}
    </div>
  );
}
