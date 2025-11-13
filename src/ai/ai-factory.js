import { OpenAIProvider } from './providers/openai-provider.js';
import { GeminiProvider } from './providers/gemini-provider.js';
import config from '../../config/config.js';

/**
 * Factory for creating AI provider instances
 */
export class AIFactory {
  /**
   * Create an AI provider instance based on configuration
   * @param {string} providerType - 'openai' or 'gemini' (optional, uses config default if not provided)
   * @returns {BaseAIProvider} AI provider instance
   */
  static createProvider(providerType = null) {
    const provider = providerType || config.ai.provider;

    switch (provider.toLowerCase()) {
      case 'openai':
        return new OpenAIProvider({
          apiKey: config.ai.openai.apiKey,
          model: config.ai.openai.model
        });
      
      case 'gemini':
        return new GeminiProvider({
          apiKey: config.ai.gemini.apiKey,
          model: config.ai.gemini.model
        });
      
      default:
        throw new Error(`Unsupported AI provider: ${provider}. Supported providers: 'openai', 'gemini'`);
    }
  }

  /**
   * Get the default provider
   * @returns {BaseAIProvider} Default AI provider instance
   */
  static getDefaultProvider() {
    return this.createProvider();
  }

  /**
   * Check if a provider is configured
   * @param {string} providerType - 'openai' or 'gemini'
   * @returns {boolean} True if provider is configured
   */
  static isProviderConfigured(providerType) {
    try {
      const provider = this.createProvider(providerType);
      return provider.isConfigured();
    } catch (error) {
      return false;
    }
  }
}

export default AIFactory;

