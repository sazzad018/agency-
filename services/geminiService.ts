

import { GoogleGenAI, Type } from "@google/genai";
import type { Message, AIOffer } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY is not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

export const analyzeWithGemini = async (
  prompt: string,
  model: 'gemini-2.5-flash' | 'gemini-2.5-pro',
  useThinkingMode: boolean = false
): Promise<string> => {
  if (!API_KEY) {
    return Promise.reject(new Error("API key is not configured."));
  }
  
  try {
    const config: any = {}; // Use `any` for flexible config
    if (useThinkingMode && model === 'gemini-2.5-pro') {
      config.thinkingConfig = { thinkingBudget: 32768 };
    }

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      ...(Object.keys(config).length > 0 && { config }),
    });

    return response.text;
  } catch (error) {
    console.error(`Error analyzing with ${model}:`, error);
    throw new Error(`Failed to generate analysis. Please check the API key and network connection.`);
  }
};

export const summarizeText = async (transcript: string): Promise<string> => {
    const prompt = `আপনি একজন বিশেষজ্ঞ সহকারী। আপনার কাজ হলো একটি ক্লায়েন্ট মিটিংয়ের ট্রান্সক্রিপ্ট থেকে একটি সুস্পষ্ট এবং সংক্ষিপ্ত সারসংক্ষেপ তৈরি করা। মূল আলোচনার বিষয়গুলো এবং গুরুত্বপূর্ণ সিদ্ধান্তগুলো বুলেট পয়েন্ট আকারে তালিকাভুক্ত করুন। সম্পূর্ণ আউটপুট অবশ্যই সাবলীল বাংলা ভাষায় হতে হবে।

    ট্রান্সক্রিপ্ট:
    "${transcript}"

    সারসংক্ষেপ ও গুরুত্বপূর্ণ বিষয়:`;
    return analyzeWithGemini(prompt, 'gemini-2.5-flash');
};

export const generateClientActionPlan = (notes: string) => {
    const prompt = `You are an expert assistant for a digital marketing agency manager. Your task is to analyze the following client notes. Provide a concise summary and then list the key action items as a bulleted list. Use markdown bold for highlighting critical terms or deadlines.

    Client Notes:
    "${notes}"

    Summary and Action Plan:`;
    return analyzeWithGemini(prompt, 'gemini-2.5-flash');
};

export const summarizeConversation = (conversationText: string) => {
    const prompt = `You are an AI assistant for a digital marketing agency. Your task is to analyze the following conversation.
    1.  Provide a one-sentence summary of the conversation's main point.
    2.  Identify the client's primary need or question.
    3.  Extract any contact information (phone number, website, email) mentioned by the client that isn't already obvious. If none, state "No new contact info found".
    4.  Suggest 2-3 professional next steps or replies for the agent.

    Format your response using Markdown headings.

    Conversation History:
    ${conversationText}`;
    return analyzeWithGemini(prompt, 'gemini-2.5-flash');
};

export const suggestProjectTasks = (projectDescription: string) => {
    const prompt = `You are a project management assistant for a digital marketing agency. Based on the following project description, break it down into a list of actionable tasks. Present them as a simple, unnumbered, bulleted list (using hyphens). Do not add any introductory text, just the list.

    Project Description:
    "${projectDescription}"

    Suggested Tasks:`;
    return analyzeWithGemini(prompt, 'gemini-2.5-flash');
};


export const improvePrivacyPolicy = (policyText: string) => {
    const prompt = `You are a legal and marketing expert specializing in digital agencies. Review the following privacy policy text. Your task is to rewrite and enhance it to be more comprehensive, professional, and clear for a digital marketing agency's clients. Cover common topics like data collection from websites/ads, data usage, third-party services, and user rights. Format the output in well-structured Markdown.

    Original Policy Text:
    "${policyText}"

    Improved Privacy Policy:`;
    return analyzeWithGemini(prompt, 'gemini-2.5-pro', true);
};


export const generateSmartReplies = async (conversationHistory: Message[], quickMessageTemplates: string[]): Promise<string[]> => {
  if (!API_KEY) {
    console.warn("API key not set, skipping smart replies.");
    return [];
  }
  
  try {
    const conversationText = conversationHistory
      .map(msg => `${msg.sender === 'user' ? 'Client' : 'Agent'}: ${msg.text}`)
      .join('\n');
    
    const lastMessage = conversationHistory[conversationHistory.length - 1];
    if (!lastMessage || lastMessage.sender !== 'user') {
      return [];
    }

    const prompt = `আপনি একজন ডিজিটাল মার্কেটিং এজেন্টের AI সহকারী। আপনার কাজ হলো ক্লায়েন্টদের দ্রুত উত্তর দিতে সাহায্য করা।
    কথোপকথনের প্রেক্ষাপটে ক্লায়েন্টের শেষ বার্তাটি বিশ্লেষণ করুন।
    সেই বিশ্লেষণের উপর ভিত্তি করে ৩টি সংক্ষিপ্ত, পেশাদার এবং স্বাভাবিক বাংলা ভাষায় উত্তরের পরামর্শ দিন।

    **কথোপকথনের ইতিহাস:**
    ${conversationText}

    **ক্লায়েন্টের শেষ বার্তা:**
    "${lastMessage.text}"

    **নির্দেশনা:**
    - উত্তরগুলো অবশ্যই **বাংলা ভাষায়** হতে হবে।
    - উত্তর তৈরি করলে, সেগুলো সংক্ষিপ্ত (৫-১৫ শব্দ) এবং বন্ধুত্বপূর্ণ কিন্তু পেশাদার হতে হবে।
    - ৩টির বেশি পরামর্শ দেবেন না।
    `;

    const schema = {
      type: Type.OBJECT,
      properties: {
        suggestions: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
          },
          description: "An array of up to 3 reply suggestions in Bengali."
        },
      },
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "আপনি একজন ডিজিটাল মার্কেটিং এজেন্টের জন্য একজন AI সহকারী। আপনার লক্ষ্য ক্লায়েন্টদের দ্রুত এবং পেশাদারভাবে উত্তর দিতে সহায়তা করা। আপনার উত্তরটি একটি JSON অবজেক্ট হিসাবে ফেরত দিন যেখানে 'suggestions' নামে একটি কী থাকবে এবং এর মান হবে স্ট্রিংগুলির একটি অ্যারে। যদি কোনো পরামর্শ প্রাসঙ্গিক না হয়, একটি খালি অ্যারে ফেরত দিন। সমস্ত পরামর্শ অবশ্যই বাংলা ভাষায় হতে হবে। (You are an AI assistant for a solo digital marketing agent. Your goal is to help them respond to clients quickly and professionally. Return your response as a JSON object with a single key 'suggestions' which is an array of strings. If no suggestions are relevant, return an empty array. All suggestions must be in Bengali.)",
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text);
    return result.suggestions || [];

  } catch (error) {
    console.error("Error generating smart replies:", error);
    return []; // Return empty array on error
  }
};


export const generateSimilarReplySuggestion = async (
  currentTypedMessage: string,
  allAgentMessages: string[],
  conversationHistory: Message[]
): Promise<string | null> => {
  if (!API_KEY) {
    console.warn("API key not set, skipping similar reply suggestion.");
    return null;
  }
  
  if (currentTypedMessage.trim().length < 15) { // Don't trigger for very short messages
      return null;
  }

  try {
    const conversationText = conversationHistory
      .map(msg => `${msg.sender === 'user' ? 'Client' : 'Agent'}: ${msg.text}`)
      .join('\n');
    
    const messageHistorySample = allAgentMessages.slice(-100).join('\n---\n');

    const prompt = `
    You are an AI assistant for a solo digital marketing agent. Your task is to help them write replies faster by suggesting relevant messages they've sent in the past.

    Analyze the agent's "Current Draft Message" in the context of the "Current Conversation".
    Then, search through the "Agent's Past Messages" to find the single most semantically similar and relevant message that could be a good completion or alternative to what the agent is currently typing.

    **Current Conversation:**
    ${conversationText}

    **Agent's Current Draft Message:**
    "${currentTypedMessage}"

    **Agent's Past Messages (from other conversations):**
    ${messageHistorySample}

    Based on all this, find the best single message from the past to suggest. The suggestion should be a full, complete message.
    If you find a highly relevant match, return it. If no past message is a good fit, return null.
    `;

    const schema = {
      type: Type.OBJECT,
      properties: {
        suggestion: {
          type: Type.STRING,
          description: "A single, full message text from the agent's past messages that is highly relevant, or null if no good match is found.",
        },
      },
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "You are an AI assistant that finds and suggests relevant past messages. You MUST respond with a JSON object containing a 'suggestion' key. The value should be the full suggested message as a string, or null.",
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text);
    if (result.suggestion && result.suggestion.trim().toLowerCase() !== 'null' && result.suggestion.trim().toLowerCase() !== currentTypedMessage.trim().toLowerCase()) {
        return result.suggestion;
    }
    
    return null;

  } catch (error) {
    console.error("Error generating similar reply suggestion:", error);
    return null;
  }
};

export const generateWeeklyOffers = async (conversationData: string): Promise<AIOffer[]> => {
  if (!API_KEY) {
    throw new Error("API key is not configured.");
  }

  const prompt = `
  আপনি বাংলাদেশের একটি ডিজিটাল মার্কেটিং এজেন্সির সিনিয়র স্ট্র্যাটেজিস্ট। আপনার কাজ হলো ক্লায়েন্টদের সাম্প্রতিক কথোপকথনের ডেটা বিশ্লেষণ করা। এই কথোপকথনগুলো থেকে সাধারণ চাহিদা, প্রশ্ন এবং আগ্রহের বিষয়গুলো চিহ্নিত করে ৫-৬টি জেনেরিক স্পেশাল অফার তৈরি করতে হবে যা এজেন্সিটি তার সব ক্লায়েন্টকে দিতে পারে।

  এজেন্সির প্রধান সার্ভিসগুলো হলো:
  - ফেসবুক মার্কেটিং
  - ওয়েবসাইট ডেভেলপমেন্ট
  - ল্যান্ডিং পেজ ডিজাইন

  আপনি এর সাথে সম্পর্কিত অন্যান্য ডিজিটাল মার্কেটিং সার্ভিসও প্রস্তাব করতে পারেন।

  প্রতিটি অফারের জন্য, একটি আকর্ষণীয় শিরোনাম, অফারটিতে কী কী অন্তর্ভুক্ত রয়েছে তার একটি বিস্তারিত বিবরণ, এবং কথোপকথনের ডেটার উপর ভিত্তি করে এই অফারটি কেন কার্যকর হবে তার একটি সংক্ষিপ্ত যুক্তি প্রদান করুন। আপনার সম্পূর্ণ আউটপুট অবশ্যই পেশাদার কিন্তু বন্ধুত্বপূর্ণ বাংলা ভাষায় হতে হবে।

  এখানে কথোপকথনের ডেটা:
  ${conversationData}
  `;

  const schema = {
    type: Type.OBJECT,
    properties: {
      offers: {
        type: Type.ARRAY,
        description: "An array of 5-6 special offer suggestions in Bengali.",
        items: {
          type: Type.OBJECT,
          properties: {
            offerTitle: {
              type: Type.STRING,
              description: "A catchy title for the offer in Bengali."
            },
            offerDescription: {
              type: Type.STRING,
              description: "A detailed description of what the offer includes, in Bengali."
            },
            reasoning: {
              type: Type.STRING,
              description: "A brief explanation in Bengali on why this offer is recommended based on the conversations."
            }
          },
          required: ["offerTitle", "offerDescription", "reasoning"]
        }
      }
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text);
    return result.offers || [];
  } catch (error) {
    console.error("Error generating weekly offers:", error);
    throw new Error("Failed to generate weekly offers.");
  }
};

export const generateBengaliAdHeadlines = async (productName: string): Promise<string[]> => {
  if (!API_KEY) {
    throw new Error("API key is not configured.");
  }

  const prompt = `আপনি একজন বিজ্ঞাপন কপিরাইটিং বিশেষজ্ঞ। আপনার কাজ হলো বাংলাদেশের বাজারের জন্য একটি পণ্যের নাম থেকে ৩টি আকর্ষণীয় এবং সংক্ষিপ্ত ফেসবুক বিজ্ঞাপনের হেডলাইন তৈরি করা।

  পণ্যের নাম: "${productName}"

  নির্দেশনা:
  - হেডলাইনগুলো অবশ্যই বাংলা ভাষায় হতে হবে।
  - প্রতিটি হেডলাইন সংক্ষিপ্ত এবং মনোযোগ আকর্ষণ করার মতো হতে হবে।
  - ৩টির বেশি হেডলাইন দেবেন না।`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      headlines: {
        type: Type.ARRAY,
        description: "An array of 3 catchy ad headlines in Bengali.",
        items: {
          type: Type.STRING,
        }
      }
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text);
    return result.headlines || [];
  } catch (error) {
    console.error("Error generating Bengali ad headlines:", error);
    throw new Error("Failed to generate headlines.");
  }
};

export const generateFacebookAdCopy = async (
  clientInfo: { name: string; tags?: string[] },
  productInfo: string,
  offer: string,
  tone: string
): Promise<string> => {
  const prompt = `আপনি একজন বিশেষজ্ঞ ফেসবুক বিজ্ঞাপন কপিরাইটার। আপনার কাজ হলো বাংলাদেশের বাজারের জন্য একটি আকর্ষণীয় ফেসবুক পোস্ট তৈরি করা।

  **ক্লায়েন্টের তথ্য:**
  - নাম: ${clientInfo.name}
  - ইন্ডাস্ট্রি/ট্যাগ: ${clientInfo.tags?.join(', ') || 'সাধারণ'}

  **প্রোডাক্ট/সার্ভিস:**
  ${productInfo}

  **অফার/মূল বার্তা:**
  ${offer}

  **টোন:**
  ${tone}

  **নির্দেশনা:**
  - একটি মনোযোগ আকর্ষণকারী প্রথম লাইন লিখুন।
  - প্রোডাক্ট বা অফারের সুবিধাগুলো ২-৩টি বুলেট পয়েন্টে তুলে ধরুন।
  - একটি স্পষ্ট কল-টু-অ্যাকশন (Call-to-Action) দিন। যেমন: "জানতে ইনবক্স করুন" বা "অর্ডার করতে ক্লিক করুন"।
  - ৩-৫টি প্রাসঙ্গিক বাংলা ও ইংরেজি হ্যাশট্যাগ ব্যবহার করুন।
  - পোস্টটি সংক্ষিপ্ত এবং মোবাইল-ফ্রেন্ডলি রাখুন।
  - প্রয়োজনে প্রাসঙ্গিক ইমোজি ব্যবহার করুন।

  এখন ফেসবুক পোস্টটি তৈরি করুন:`;
  return analyzeWithGemini(prompt, 'gemini-2.5-pro', true);
};

export const generateBlogPostIdeas = async (
  clientInfo: { name: string; tags?: string[] },
  topic: string,
  tone: string
): Promise<{ title: string; description: string; }[]> => {
  if (!API_KEY) {
    throw new Error("API key is not configured.");
  }

  const prompt = `আপনি একজন কন্টেন্ট স্ট্র্যাটেজিস্ট। বাংলাদেশের দর্শকের জন্য নিচের টপিকের উপর ভিত্তি করে ৫টি আকর্ষণীয় ব্লগ পোস্টের আইডিয়া দিন। প্রতিটি আইডিয়ার জন্য একটি শিরোনাম এবং এক বাক্যের একটি সংক্ষিপ্ত বিবরণ দিন। ক্লায়েন্টের ইন্ডাস্ট্রির কথাও মাথায় রাখবেন।

  **ক্লায়েন্টের তথ্য:**
  - নাম: ${clientInfo.name}
  - ইন্ডাস্ট্রি/ট্যাগ: ${clientInfo.tags?.join(', ') || 'General'}

  **মূল টপিক:**
  ${topic}

  **টোন:**
  ${tone}`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      ideas: {
        type: Type.ARRAY,
        description: "5 blog post ideas, each with a title and a short description.",
        items: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "The catchy title of the blog post in Bengali."
            },
            description: {
              type: Type.STRING,
              description: "A one-sentence description of the blog post in Bengali."
            }
          },
          required: ["title", "description"]
        }
      }
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text);
    return result.ideas || [];
  } catch (error) {
    console.error("Error generating blog post ideas:", error);
    throw new Error("Failed to generate blog post ideas.");
  }
};

export const generateEmailNewsletter = async (
  clientInfo: { name: string; tags?: string[] },
  subject: string,
  mainPoints: string,
  tone: string
): Promise<string> => {
  const prompt = `আপনি একজন ইমেইল মার্কেটিং বিশেষজ্ঞ। নিচের তথ্য ব্যবহার করে একটি সংক্ষিপ্ত এবং কার্যকর ইমেইল নিউজলেটার ড্রাফট তৈরি করুন। আউটপুটটি মার্কডাউন ফরম্যাটে দিন।

  **ক্লায়েন্টের তথ্য:**
  - নাম: ${clientInfo.name}
  - ইন্ডাস্ট্রি/ট্যাগ: ${clientInfo.tags?.join(', ') || 'General'}

  **ইমেইলের বিষয় (Subject):**
  ${subject}

  **মূল পয়েন্ট (বুলেট পয়েন্ট আকারে):**
  ${mainPoints}

  **টোন:**
  ${tone}

  **নির্দেশনা:**
  - প্রথমে একটি আকর্ষণীয় সাবজেক্ট লাইন লিখুন।
  - একটি সংক্ষিপ্ত ভূমিকা দিয়ে শুরু করুন।
  - ব্যবহারকারীর দেওয়া মূল পয়েন্টগুলো ব্যবহার করে ইমেইলের বডি তৈরি করুন।
  - একটি পরিষ্কার কল-টু-অ্যাকশন (Call-to-Action) দিয়ে শেষ করুন।
  - পুরো ইমেইলটি বন্ধুত্বপূর্ণ কিন্তু পেশাদার রাখুন।

  এখন নিউজলেটারটি তৈরি করুন:`;
  return analyzeWithGemini(prompt, 'gemini-2.5-pro', true);
};
