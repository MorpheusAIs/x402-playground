"use client";

import { useState, useEffect } from "react";
import { SiteHeader } from "@/components/site-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, Check, X } from "lucide-react";

interface ProviderSettings {
  apiKey: string;
  selectedModels: string[];
}

interface Settings {
  morpheus: ProviderSettings;
  openai: ProviderSettings;
  gemini: ProviderSettings;
}

interface Model {
  id: string;
  name: string;
}

const OPENAI_MODELS: Model[] = [
  { id: "gpt-4o", name: "GPT-4o" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini" },
  { id: "gpt-4-turbo", name: "GPT-4 Turbo" },
  { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
];

const GEMINI_MODELS: Model[] = [
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash" },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro" },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    morpheus: { apiKey: "", selectedModels: [] },
    openai: { apiKey: "", selectedModels: [] },
    gemini: { apiKey: "", selectedModels: [] },
  });

  const [morpheusModels, setMorpheusModels] = useState<Model[]>([]);
  const [loadingMorpheusModels, setLoadingMorpheusModels] = useState(false);
  const [morpheusModelsOpen, setMorpheusModelsOpen] = useState(false);
  const [openaiModelsOpen, setOpenaiModelsOpen] = useState(false);
  const [geminiModelsOpen, setGeminiModelsOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem("llm-provider-settings");
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  // Fetch Morpheus models from our API route (which proxies active models JSON)
  useEffect(() => {
    const fetchMorpheusModels = async () => {
      setLoadingMorpheusModels(true);
      try {
        const response = await fetch("/api/morpheus-models");
        
        if (response.ok) {
          const data = await response.json();
          if (data.models && Array.isArray(data.models)) {
            setMorpheusModels(data.models);
          }
        }
      } catch (error) {
        console.error("Error fetching Morpheus models:", error);
      } finally {
        setLoadingMorpheusModels(false);
      }
    };

    fetchMorpheusModels();
  }, []);

  const handleApiKeyChange = (
    provider: keyof Settings,
    value: string
  ) => {
    setSettings((prev) => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        apiKey: value,
      },
    }));
  };

  const handleModelToggle = (
    provider: keyof Settings,
    modelId: string
  ) => {
    setSettings((prev) => {
      const currentModels = prev[provider].selectedModels;
      const newModels = currentModels.includes(modelId)
        ? currentModels.filter((id) => id !== modelId)
        : [...currentModels, modelId];

      return {
        ...prev,
        [provider]: {
          ...prev[provider],
          selectedModels: newModels,
        },
      };
    });
  };

  const handleSave = () => {
    localStorage.setItem("llm-provider-settings", JSON.stringify(settings));
    setSaveMessage("Settings saved successfully!");
    setTimeout(() => setSaveMessage(null), 3000);
    
    // Dispatch event to notify other components
    window.dispatchEvent(new CustomEvent("settingsUpdated", { detail: settings }));
  };

  const handleReset = () => {
    const resetSettings: Settings = {
      morpheus: { apiKey: "", selectedModels: [] },
      openai: { apiKey: "", selectedModels: [] },
      gemini: { apiKey: "", selectedModels: [] },
    };
    setSettings(resetSettings);
    localStorage.removeItem("llm-provider-settings");
    setSaveMessage("Settings reset successfully!");
    setTimeout(() => setSaveMessage(null), 3000);
    
    // Dispatch event to notify other components
    window.dispatchEvent(new CustomEvent("settingsUpdated", { detail: resetSettings }));
  };

  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 flex-col p-4">
        <div className="@container/main flex flex-1 flex-col gap-6 p-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground">
              Configure your LLM provider settings and API keys
            </p>
          </div>

          {/* LLM Provider Keys Section */}
          <div className="border rounded-lg p-6">
            <div className="space-y-2 mb-6">
              <h2 className="text-xl font-semibold">LLM Provider Keys</h2>
              <p className="text-sm text-muted-foreground">
                Set your own LLM provider API keys
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Morpheus AI Gateway */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Morpheus AI Gateway
                  </label>
                  <Input
                    type="password"
                    placeholder="sk-..."
                    value={settings.morpheus.apiKey}
                    onChange={(e) =>
                      handleApiKeyChange("morpheus", e.target.value)
                    }
                  />
                </div>

                <Collapsible
                  open={morpheusModelsOpen}
                  onOpenChange={setMorpheusModelsOpen}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                    >
                      <span className="text-sm">
                        List models ({settings.morpheus.selectedModels.length})
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          morpheusModelsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2">
                    <div className="border rounded-md p-2 max-h-60 overflow-y-auto space-y-2">
                      {loadingMorpheusModels ? (
                        <div className="text-sm text-muted-foreground p-2">
                          Loading models...
                        </div>
                      ) : morpheusModels.length === 0 ? (
                        <div className="text-sm text-muted-foreground p-2">
                          No models available
                        </div>
                      ) : (
                        morpheusModels.map((model) => (
                          <div
                            key={model.id}
                            className="flex items-center space-x-2 p-2 hover:bg-accent rounded"
                          >
                            <Checkbox
                              id={`morpheus-${model.id}`}
                              checked={settings.morpheus.selectedModels.includes(
                                model.id
                              )}
                              onCheckedChange={() =>
                                handleModelToggle("morpheus", model.id)
                              }
                            />
                            <label
                              htmlFor={`morpheus-${model.id}`}
                              className="text-sm cursor-pointer flex-1"
                            >
                              {model.name}
                            </label>
                          </div>
                        ))
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>

              {/* OpenAI */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">OpenAI</label>
                  <Input
                    type="password"
                    placeholder="sk-..."
                    value={settings.openai.apiKey}
                    onChange={(e) =>
                      handleApiKeyChange("openai", e.target.value)
                    }
                  />
                </div>

                <Collapsible
                  open={openaiModelsOpen}
                  onOpenChange={setOpenaiModelsOpen}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                      disabled={!settings.openai.apiKey}
                    >
                      <span className="text-sm">
                        List models ({settings.openai.selectedModels.length})
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          openaiModelsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2">
                    <div className="border rounded-md p-2 max-h-60 overflow-y-auto space-y-2">
                      {OPENAI_MODELS.map((model) => (
                        <div
                          key={model.id}
                          className="flex items-center space-x-2 p-2 hover:bg-accent rounded"
                        >
                          <Checkbox
                            id={`openai-${model.id}`}
                            checked={settings.openai.selectedModels.includes(
                              model.id
                            )}
                            onCheckedChange={() =>
                              handleModelToggle("openai", model.id)
                            }
                          />
                          <label
                            htmlFor={`openai-${model.id}`}
                            className="text-sm cursor-pointer flex-1"
                          >
                            {model.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>

              {/* Gemini */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Gemini</label>
                  <Input
                    type="password"
                    placeholder="AIza..."
                    value={settings.gemini.apiKey}
                    onChange={(e) =>
                      handleApiKeyChange("gemini", e.target.value)
                    }
                  />
                </div>

                <Collapsible
                  open={geminiModelsOpen}
                  onOpenChange={setGeminiModelsOpen}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                      disabled={!settings.gemini.apiKey}
                    >
                      <span className="text-sm">
                        List models ({settings.gemini.selectedModels.length})
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          geminiModelsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2">
                    <div className="border rounded-md p-2 max-h-60 overflow-y-auto space-y-2">
                      {GEMINI_MODELS.map((model) => (
                        <div
                          key={model.id}
                          className="flex items-center space-x-2 p-2 hover:bg-accent rounded"
                        >
                          <Checkbox
                            id={`gemini-${model.id}`}
                            checked={settings.gemini.selectedModels.includes(
                              model.id
                            )}
                            onCheckedChange={() =>
                              handleModelToggle("gemini", model.id)
                            }
                          />
                          <label
                            htmlFor={`gemini-${model.id}`}
                            className="text-sm cursor-pointer flex-1"
                          >
                            {model.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="flex items-center gap-2">
                {saveMessage && (
                  <div className="flex items-center gap-2 text-sm text-green-600">
                    <Check className="h-4 w-4" />
                    {saveMessage}
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={handleReset}>
                  Reset
                </Button>
                <Button onClick={handleSave}>Save Settings</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

