/**
 * Conversation History Management
 * Stores and retrieves chat conversations from localStorage
 */

export interface ConversationMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ConversationMessage[];
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = "x402-conversation-history";
const MAX_CONVERSATIONS = 50;

/**
 * Generate a unique ID for conversations
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate a title from the first user message
 */
function generateTitle(messages: ConversationMessage[]): string {
  const firstUserMessage = messages.find((m) => m.role === "user");
  if (!firstUserMessage) return "New Conversation";

  const content = firstUserMessage.content.trim();
  const title = content.length > 35 ? content.substring(0, 35) + "..." : content;
  return title || "New Conversation";
}

/**
 * Get all conversations from localStorage
 */
export function getConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const conversations = JSON.parse(stored) as Conversation[];
    return conversations.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (error) {
    console.error("Error loading conversations:", error);
    return [];
  }
}

/**
 * Get a specific conversation by ID
 */
export function getConversation(id: string): Conversation | null {
  const conversations = getConversations();
  return conversations.find((c) => c.id === id) || null;
}

/**
 * Save a new conversation
 */
export function saveConversation(messages: ConversationMessage[]): string {
  if (typeof window === "undefined") return "";
  
  try {
    const conversations = getConversations();
    const id = generateId();
    const now = Date.now();
    
    const newConversation: Conversation = {
      id,
      title: generateTitle(messages),
      messages,
      createdAt: now,
      updatedAt: now,
    };
    
    conversations.unshift(newConversation);
    
    // Keep only the most recent conversations
    if (conversations.length > MAX_CONVERSATIONS) {
      conversations.splice(MAX_CONVERSATIONS);
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    return id;
  } catch (error) {
    console.error("Error saving conversation:", error);
    return "";
  }
}

/**
 * Update an existing conversation
 */
export function updateConversation(id: string, messages: ConversationMessage[]): void {
  if (typeof window === "undefined") return;
  
  try {
    const conversations = getConversations();
    const index = conversations.findIndex((c) => c.id === id);
    
    if (index !== -1) {
      conversations[index].messages = messages;
      conversations[index].title = generateTitle(messages);
      conversations[index].updatedAt = Date.now();
      
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    }
  } catch (error) {
    console.error("Error updating conversation:", error);
  }
}

/**
 * Delete a conversation
 */
export function deleteConversation(id: string): void {
  if (typeof window === "undefined") return;
  
  try {
    const conversations = getConversations();
    const filtered = conversations.filter((c) => c.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("Error deleting conversation:", error);
  }
}

/**
 * Clear all conversations
 */
export function clearAllConversations(): void {
  if (typeof window === "undefined") return;
  
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Error clearing conversations:", error);
  }
}

