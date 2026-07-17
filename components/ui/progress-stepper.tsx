"use client";

import { useState, useEffect } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Step {
    id: string;
    title: string;
    description: string;
}

interface ProgressStepperProps {
    steps: Step[];
    storageKey?: string;
}

export function ProgressStepper({ steps, storageKey = 'onboarding-progress' }: ProgressStepperProps) {
    const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
    const [showConfetti, setShowConfetti] = useState(false);

    // Load from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            setCompletedSteps(new Set(JSON.parse(saved)));
        }
    }, [storageKey]);

    // Save to localStorage whenever completedSteps changes
    useEffect(() => {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(completedSteps)));

        // Show confetti when all steps are complete
        if (completedSteps.size === steps.length && steps.length > 0) {
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 3000);
        }
    }, [completedSteps, storageKey, steps.length]);

    const toggleStep = (stepId: string) => {
        setCompletedSteps(prev => {
            const newSet = new Set(prev);
            if (newSet.has(stepId)) {
                newSet.delete(stepId);
            } else {
                newSet.add(stepId);
            }
            return newSet;
        });
    };

    const progress = (completedSteps.size / steps.length) * 100;
    const isComplete = completedSteps.size === steps.length;

    return (
        <Card className="relative overflow-hidden">
            {/* Confetti Effect */}
            {showConfetti && (
                <div className="absolute inset-0 pointer-events-none z-50">
                    {Array.from({ length: 30 }).map((_, i) => (
                        <div
                            key={i}
                            className="absolute w-2 h-2 bg-gradient-to-br from-primary to-accent rounded-full animate-bounce-gentle"
                            style={{
                                left: `${Math.random() * 100}%`,
                                top: `${Math.random() * 100}%`,
                                animationDelay: `${Math.random() * 0.5}s`,
                                opacity: Math.random() * 0.7 + 0.3,
                            }}
                        />
                    ))}
                </div>
            )}

            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
                        Getting Started
                        {isComplete && <Sparkles className="h-5 w-5 text-indigo-500 animate-pulse" />}
                    </CardTitle>
                    <span className="text-sm font-semibold text-muted-foreground">
                        {completedSteps.size}/{steps.length}
                    </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500 ease-out"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </CardHeader>

            <CardContent>
                {isComplete ? (
                    <div className="text-center py-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent mb-4">
                            <Check className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">All Done! 🎉</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            You've completed all the setup steps. You're ready to go!
                        </p>
                        <Button
                            onClick={() => setCompletedSteps(new Set())}
                            variant="outline"
                            size="sm"
                        >
                            Reset Progress
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {steps.map((step, index) => {
                            const isCompleted = completedSteps.has(step.id);

                            return (
                                <button
                                    key={step.id}
                                    onClick={() => toggleStep(step.id)}
                                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${isCompleted
                                            ? 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800'
                                            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        {/* Checkbox */}
                                        <div className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isCompleted
                                                ? 'bg-indigo-500 border-indigo-500'
                                                : 'border-gray-300 dark:border-gray-600'
                                            }`}>
                                            {isCompleted && <Check className="h-4 w-4 text-white" />}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isCompleted
                                                        ? 'bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300'
                                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                                    }`}>
                                                    Step {index + 1}
                                                </span>
                                            </div>
                                            <h4 className={`font-semibold text-sm mb-1 ${isCompleted ? 'line-through text-muted-foreground' : ''
                                                }`}>
                                                {step.title}
                                            </h4>
                                            <p className="text-xs text-muted-foreground">
                                                {step.description}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
