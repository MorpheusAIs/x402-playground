"use client";

import { useState, useEffect } from "react";

export interface ProviderSettings {
  apiKey: string;
  selectedModels: string[];
}

export interface Settings {
  morpheus: ProviderSettings;
  openai: ProviderSettings;
  gemini: ProviderSettings;
}

export interface ModelOption {
  name: string;
  value: string;
  provider: "morpheus" | "openai" | "gemini";
}

const DEFAULT_MODELS: ModelOption[] = [
  {
    name: "GPT-5 nano",
    value: "gpt-5-nano",
    provider: "openai",
  },
  {
    name: "Gemini 2.0 Flash",
    value: "gemini-2.0-flash",
    provider: "gemini",
  },
  {
    name: "Llama by Morpheus",
    value: "llama-3.3-70b:web",
    provider: "morpheus",
  },
];

// Map of model IDs to display names
const MODEL_DISPLAY_NAMES: Record<string, string> = {
  "gpt-4o": "GPT-4o",
  "gpt-4o-mini": "GPT-4o Mini",
  "gpt-4-turbo": "GPT-4 Turbo",
  "gpt-3.5-turbo": "GPT-3.5 Turbo",
  "gemini-2.0-flash": "Gemini 2.0 Flash",
  "gemini-1.5-pro": "Gemini 1.5 Pro",
  "gemini-1.5-flash": "Gemini 1.5 Flash",
};

export function useSettings() {
  const [settings, setSettings] = useState<Settings>({
    morpheus: { apiKey: "", selectedModels: [] },
    openai: { apiKey: "", selectedModels: [] },
    gemini: { apiKey: "", selectedModels: [] },
  });

  const [availableModels, setAvailableModels] = useState<ModelOption[]>(DEFAULT_MODELS);

  useEffect(() => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem("llm-provider-settings");
    if (savedSettings) {
      const parsedSettings = JSON.parse(savedSettings);
      setSettings(parsedSettings);
      updateAvailableModels(parsedSettings);
    }

    // Listen for settings updates
    const handleSettingsUpdate = (event: CustomEvent<Settings>) => {
      setSettings(event.detail);
      updateAvailableModels(event.detail);
    };

    window.addEventListener("settingsUpdated", handleSettingsUpdate as EventListener);
    return () => {
      window.removeEventListener("settingsUpdated", handleSettingsUpdate as EventListener);
    };
  }, []);

  const updateAvailableModels = (newSettings: Settings) => {
    // Always start with default models as baseline
    const models: ModelOption[] = [...DEFAULT_MODELS];
    
    // Track model values to avoid duplicates
    const modelValues = new Set(DEFAULT_MODELS.map(m => m.value));

    // Add Morpheus models if selected
    if (newSettings.morpheus.selectedModels.length > 0) {
      newSettings.morpheus.selectedModels.forEach((modelId) => {
        if (!modelValues.has(modelId)) {
          models.push({
            name: MODEL_DISPLAY_NAMES[modelId] || modelId,
            value: modelId,
            provider: "morpheus",
          });
          modelValues.add(modelId);
        }
      });
    }

    // Add OpenAI models if key is set and models selected
    if (newSettings.openai.apiKey && newSettings.openai.selectedModels.length > 0) {
      newSettings.openai.selectedModels.forEach((modelId) => {
        if (!modelValues.has(modelId)) {
          models.push({
            name: MODEL_DISPLAY_NAMES[modelId] || modelId,
            value: modelId,
            provider: "openai",
          });
          modelValues.add(modelId);
        }
      });
    }

    // Add Gemini models if key is set and models selected
    if (newSettings.gemini.apiKey && newSettings.gemini.selectedModels.length > 0) {
      newSettings.gemini.selectedModels.forEach((modelId) => {
        if (!modelValues.has(modelId)) {
          models.push({
            name: MODEL_DISPLAY_NAMES[modelId] || modelId,
            value: modelId,
            provider: "gemini",
          });
          modelValues.add(modelId);
        }
      });
    }

    setAvailableModels(models);
  };

  return {
    settings,
    availableModels,
  };
}

