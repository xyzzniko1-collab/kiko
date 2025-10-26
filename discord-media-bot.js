    // ===== COMMAND: HELP =====
    if (command === 'help') {
        const helpEmbed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('ðŸ¤– Multi-Purpose Discord Bot')
            .setDescription('Bot lengkap dengan AI, media processing, dan berbagai fitur!')
            .addFields(
                { 
                    name: 'ðŸ¤– AI Commands', 
                    value: '`!ai <pesan>` - Chat dengan AI\n`!imagine <prompt>` - Generate gambar AI\n`!video <prompt>` - Generate video AI\n`!analyze <image>` - Analisis gambar\n`!voice <text>` - Text to speech' 
                },
                { 
                    name: 'ðŸ‘‹ Welcome/Goodbye', 
                    value: 'Otomatis menyambut member baru dengan card keren!' 
                },
                { 
                    name: 'ðŸŽ« Ticket System', 
                    value: '`!ticket` - Buat ticket\n`!ticketpanel` - Setup panel (Admin)' 
                },
                { 
                    name: 'ðŸŽµ TikTok Verification', 
                    value: '`!verify` - Verifikasi follow TikTok\n`!approve <userID>` - Approve (Staff)' 
                },
                { 
                    name: 'ðŸ‘‘ Role Management', 
                    value: '`!giverole <@user> <@role>` - Beri role\n`!removerole <@user> <@role>` - Hapus role' 
                },
                { 
                    name: 'ðŸ“¥ Media Downloader', 
                    value: '`!download <url>` - Download TikTok/Instagram\n`!dl <url> hd` - Download HD' 
                },
                { 
                    name: 'âœ¨ HD Enhancement', 
                    value: '`!hdimage <url>` - Upscale gambar 2x\n`!hdvideo <url>` - Upscale video HD' 
                },
                { 
                    name: 'ðŸš€ Vercel Deploy', 
                    value: '`!deploy <nama>` - Deploy website\n`!deploylist` - List deployments' 
                }
            )
            .setFooter({ text: 'Prefix: ' + CONFIG.PREFIX + ' | Powered by AI' });

        return message.reply({ embeds: [helpEmbed] });
    }

    // ===== AI COMMANDS =====

    // AI Chat
    if (command === 'ai' || command === 'ask') {
        if (args.length === 0) {
            return message.reply('âŒ Kirim pesan ke AI! Contoh: `!ai Jelaskan tentang black hole`');
        }

        const userMessage = args.join(' ');
        const loadingMsg = await message.reply('ðŸ¤– AI sedang berpikir...');

        try {
            const result = await chatWithAI(userMessage, message.author.id);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Error: ${result.error}`);
            }

            // Split response jika terlalu panjang
            const response = result.response;
            const maxLength = 2000;

            if (response.length <= maxLength) {
                const embed = new EmbedBuilder()
                    .setColor('#00ff00')
                    .setAuthor({ 
                        name: message.author.username, 
                        iconURL: message.author.displayAvatarURL() 
                    })
                    .setTitle('ðŸ’¬ AI Response')
                    .setDescription(response)
                    .setFooter({ text: 'Powered by GPT-4' })
                    .setTimestamp();

                await loadingMsg.edit({ content: null, embeds: [embed] });
            } else {
                // Split into multiple messages
                const chunks = response.match(new RegExp(`.{1,${maxLength}}`, 'g'));
                await loadingMsg.edit(`ðŸ¤– **AI Response:**\n\n${chunks[0]}`);
                
                for (let i = 1; i < chunks.length; i++) {
                    await message.channel.send(chunks[i]);
                }
            }

        } catch (error) {
            console.error('AI command error:', error);
            await loadingMsg.edit('âŒ Terjadi kesalahan saat berkomunikasi dengan AI.');
        }
    }

    // Reset AI Chat History
    if (command === 'resetai') {
        CONFIG.AI_CHAT_HISTORY.delete(message.author.id);
        return message.reply('âœ… Chat history dengan AI telah direset!');
    }

    // Generate Image dengan AI
    if (command === 'imagine' || command === 'generate') {
        if (args.length === 0) {
            return message.reply('âŒ Berikan deskripsi gambar! Contoh: `!imagine a cute cat wearing sunglasses in cyberpunk city`');
        }

        const prompt = args.join(' ');
        const style = args.includes('--natural') ? 'natural' : 'vivid';
        
        const loadingMsg = await message.reply('ðŸŽ¨ AI sedang melukis gambar Anda...');

        try {
            const result = await generateImageDALLE(prompt, style);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Error: ${result.error}`);
            }

            const embed = new EmbedBuilder()
                .setColor('#9b59b6')
                .setTitle('ðŸŽ¨ AI Generated Image')
                .setDescription(`**Prompt:** ${prompt}`)
                .setImage(result.imageUrl)
                .addFields(
                    { name: 'ðŸ¤– Model', value: 'DALL-E 3', inline: true },
                    { name: 'ðŸŽ­ Style', value: style, inline: true },
                    { name: 'ðŸ“ Size', value: '1024x1024', inline: true }
                )
                .setFooter({ text: `Generated for ${message.author.username}` })
                .setTimestamp();

            if (result.revisedPrompt) {
                embed.addFields({ 
                    name: 'âœ¨ Enhanced Prompt', 
                    value: result.revisedPrompt.substring(0, 1024) 
                });
            }

            await loadingMsg.edit({ content: null, embeds: [embed] });

        } catch (error) {
            console.error('Image generation error:', error);
            await loadingMsg.edit('âŒ Gagal generate gambar.');
        }
    }

    // Generate Image dengan Stable Diffusion
    if (command === 'sd' || command === 'stable') {
        if (args.length === 0) {
            return message.reply('âŒ Berikan prompt! Contoh: `!sd a beautiful sunset over mountains`');
        }

        const prompt = args.join(' ');
        const loadingMsg = await message.reply('ðŸŽ¨ Stable Diffusion sedang bekerja...');

        try {
            const result = await generateImageStableDiffusion(prompt);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Error: ${result.error}`);
            }

            const attachment = new AttachmentBuilder(result.imageBuffer, { name: 'sd_generated.png' });

            const embed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setTitle('ðŸŽ¨ Stable Diffusion XL')
                .setDescription(`**Prompt:** ${prompt}`)
                .setImage('attachment://sd_generated.png')
                .addFields(
                    { name: 'ðŸ¤– Model', value: 'SDXL 1.0', inline: true },
                    { name: 'ðŸ“ Size', value: '1024x1024', inline: true },
                    { name: 'ðŸŽ¯ Steps', value: '50', inline: true }
                )
                .setFooter({ text: `Generated for ${message.author.username}` })
                .setTimestamp();

            await loadingMsg.edit({ content: null, embeds: [embed], files: [attachment] });

            // Cleanup after 5 minutes
            setTimeout(() => {
                if (fs.existsSync(result.imagePath)) {
                    fs.unlinkSync(result.imagePath);
                }
            }, 300000);

        } catch (error) {
            console.error('SD generation error:', error);
            await loadingMsg.edit('âŒ Gagal generate gambar dengan Stable Diffusion.');
        }
    }

    // Generate Video AI
    if (command === 'genvideo' || command === 'videogen') {
        if (args.length === 0) {
            return message.reply('âŒ Berikan deskripsi video! Contoh: `!genvideo a cat walking in the rain`');
        }

        const prompt = args.join(' ');
        const loadingMsg = await message.reply('ðŸŽ¬ AI sedang membuat video... (ini bisa memakan waktu 2-5 menit)');

        try {
            const result = await generateVideo(prompt, 3);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Error: ${result.error}`);
            }

            const videoSize = fs.statSync(result.videoPath).size / (1024 * 1024);

            if (videoSize > 25) {
                const embed = new EmbedBuilder()
                    .setColor('#e67e22')
                    .setTitle('ðŸŽ¬ AI Generated Video')
                    .setDescription(`**Prompt:** ${prompt}`)
                    .addFields(
                        { name: 'ðŸ“Š Size', value: `${videoSize.toFixed(2)} MB (Too large for Discord)`, inline: true },
                        { name: 'ðŸŽ¥ Duration', value: '3 seconds', inline: true }
                    )
                    .setFooter({ text: 'Video too large - please use a file sharing service' });

                await loadingMsg.edit({ embeds: [embed] });
            } else {
                const attachment = new AttachmentBuilder(result.videoPath, { name: 'ai_video.mp4' });

                const embed = new EmbedBuilder()
                    .setColor('#3498db')
                    .setTitle('ðŸŽ¬ AI Generated Video')
                    .setDescription(`**Prompt:** ${prompt}`)
                    .addFields(
                        { name: 'ðŸ¤– Model', value: 'Zeroscope V2 XL', inline: true },
                        { name: 'ðŸ“Š Size', value: `${videoSize.toFixed(2)} MB`, inline: true },
                        { name: 'ðŸŽ¥ FPS', value: '24', inline: true }
                    )
                    .setFooter({ text: `Generated for ${message.author.username}` })
                    .setTimestamp();

                await loadingMsg.edit({ content: null, embeds: [embed], files: [attachment] });

                // Cleanup
                setTimeout(() => {
                    if (fs.existsSync(result.videoPath)) {
                        fs.unlinkSync(result.videoPath);
                    }
                }, 300000);
            }

        } catch (error) {
            console.error('Video generation error:', error);
            await loadingMsg.edit('âŒ Gagal generate video. Coba lagi nanti.');
        }
    }

    // Analyze Image
    if (command === 'analyze' || command === 'describe') {
        let imageUrl = null;

        if (message.attachments.size > 0) {
            const attachment = message.attachments.first();
            if (attachment.contentType?.startsWith('image/')) {
                imageUrl = attachment.url;
            }
        } else if (args.length > 0) {
            imageUrl = args[0];
        }

        if (!imageUrl) {
            return message.reply('âŒ Upload gambar atau berikan URL! Contoh: `!analyze <url>` atau upload gambar');
        }

        const loadingMsg = await message.reply('ðŸ” AI sedang menganalisis gambar...');

        try {
            const result = await analyzeImage(imageUrl);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Error: ${result.error}`);
            }

            const embed = new EmbedBuilder()
                .setColor('#1abc9c')
                .setTitle('ðŸ” AI Image Analysis')
                .setDescription(result.analysis)
                .setImage(imageUrl)
                .setFooter({ text: 'Powered by GPT-4 Vision' })
                .setTimestamp();

            await loadingMsg.edit({ content: null, embeds: [embed] });

        } catch (error) {
            console.error('Image analysis error:', error);
            await loadingMsg.edit('âŒ Gagal menganalisis gambar.');
        }
    }

    // Text to Speech
    if (command === 'voice' || command === 'tts') {
        if (args.length === 0) {
            return message.reply('âŒ Berikan teks! Contoh: `!voice Hello, how are you?`');
        }

        const text = args.join(' ');
        const voice = args[0] === '--voice' ? args[1] : 'alloy';
        
        const loadingMsg = await message.reply('ðŸŽ¤ Generating voice...');

        try {
            const result = await generateVoice(text, voice);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Error: ${result.error}`);
            }

            const attachment = new AttachmentBuilder(result.audioPath, { name: 'voice.mp3' });

            const embed = new EmbedBuilder()
                .setColor('#f39c12')
                .setTitle('ðŸŽ¤ AI Voice Generated')
                .setDescription(`**Text:** ${text}`)
                .addFields(
                    { name: 'ðŸ—£ï¸ Voice', value: voice, inline: true },
                    { name: 'ðŸ¤– Model', value: 'TTS-1-HD', inline: true }
                )
                const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const Canvas = require('@neoconfetti/canvas');
const { createCanvas, loadImage, registerFont } = require('canvas');

// Konfigurasi
const CONFIG = {
    TOKEN: 'YOUR_DISCORD_BOT_TOKEN_HERE',
    VERCEL_TOKEN: 'YOUR_VERCEL_TOKEN_HERE',
    PREFIX: '!',
    
    // AI APIs
    OPENAI_API_KEY: 'YOUR_OPENAI_API_KEY', // For GPT & DALL-E
    STABILITY_API_KEY: 'YOUR_STABILITY_API_KEY', // For Stable Diffusion
    REPLICATE_API_TOKEN: 'YOUR_REPLICATE_API_TOKEN', // For video generation
    HUGGINGFACE_API_KEY: 'YOUR_HUGGINGFACE_API_KEY', // Alternative AI models
    
    // Ticket System
    TICKET_CATEGORY_ID: 'YOUR_TICKET_CATEGORY_ID',
    STAFF_ROLE_ID: 'YOUR_STAFF_ROLE_ID',
    TICKETS_FILE: './tickets.json',
    
    // Welcome/Goodbye System
    WELCOME_CHANNEL_ID: 'YOUR_WELCOME_CHANNEL_ID',
    RULES_CHANNEL_ID: 'YOUR_RULES_CHANNEL_ID',
    ROLES_CHANNEL_ID: 'YOUR_ROLES_CHANNEL_ID',
    
    // TikTok Verification
    TIKTOK_USERNAME: 'xyzz.niko',
    TIKTOK_URL: 'https://www.tiktok.com/@xyzz.niko',
    VERIFIED_ROLE_ID: 'YOUR_VERIFIED_ROLE_ID',
    TIKTOK_API_KEY: 'YOUR_TIKTOK_API_KEY',
    
    // Role Management
    OWNER_ID: 'YOUR_OWNER_USER_ID',
    ADMIN_ROLE_ID: 'YOUR_ADMIN_ROLE_ID',
    
    // Directories
    TEMP_DIR: './temp',
    PROJECTS_DIR: './projects',
    PENDING_VERIFICATIONS: './verifications.json',
    AI_CACHE: './ai_cache',
    
    // AI Settings
    AI_CHAT_HISTORY: new Map(), // Store conversation history
    MAX_HISTORY: 10 // Max messages to remember per user
};

// Buat folder jika belum ada
[CONFIG.TEMP_DIR, CONFIG.PROJECTS_DIR, CONFIG.AI_CACHE].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

// ==================== AI SYSTEM ====================

// AI Chat dengan GPT-4
async function chatWithAI(userMessage, userId) {
    try {
        // Get atau create chat history
        if (!CONFIG.AI_CHAT_HISTORY.has(userId)) {
            CONFIG.AI_CHAT_HISTORY.set(userId, []);
        }
        
        const history = CONFIG.AI_CHAT_HISTORY.get(userId);
        
        // Add user message to history
        history.push({ role: 'user', content: userMessage });
        
        // Keep only last MAX_HISTORY messages
        if (history.length > CONFIG.MAX_HISTORY * 2) {
            history.splice(0, history.length - (CONFIG.MAX_HISTORY * 2));
        }
        
        // Call OpenAI API
        const response = await axios.post('https://api.openai.com/v1/chat/completions', {
            model: 'gpt-4',
            messages: [
                {
                    role: 'system',
                    content: 'Kamu adalah AI assistant yang ramah, cerdas, dan membantu. Kamu bisa berbahasa Indonesia dengan baik dan natural. Kamu juga bisa membantu dengan coding, creative writing, dan berbagai topik lainnya.'
                },
                ...history
            ],
            max_tokens: 1000,
            temperature: 0.8
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        
        const aiResponse = response.data.choices[0].message.content;
        
        // Add AI response to history
        history.push({ role: 'assistant', content: aiResponse });
        
        return { success: true, response: aiResponse };
    } catch (error) {
        console.error('AI Chat error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Generate Image dengan DALL-E 3
async function generateImageDALLE(prompt, style = 'vivid') {
    try {
        const response = await axios.post('https://api.openai.com/v1/images/generations', {
            model: 'dall-e-3',
            prompt: prompt,
            n: 1,
            size: '1024x1024',
            quality: 'hd',
            style: style // 'vivid' or 'natural'
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        
        return {
            success: true,
            imageUrl: response.data.data[0].url,
            revisedPrompt: response.data.data[0].revised_prompt
        };
    } catch (error) {
        console.error('DALL-E error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Generate Image dengan Stable Diffusion
async function generateImageStableDiffusion(prompt, negativePrompt = '') {
    try {
        const response = await axios.post('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
            text_prompts: [
                {
                    text: prompt,
                    weight: 1
                },
                {
                    text: negativePrompt || 'blurry, bad quality, distorted, ugly, bad anatomy',
                    weight: -1
                }
            ],
            cfg_scale: 7,
            height: 1024,
            width: 1024,
            steps: 50,
            samples: 1,
            style_preset: 'photographic'
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.STABILITY_API_KEY}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        
        const imageBase64 = response.data.artifacts[0].base64;
        const imageBuffer = Buffer.from(imageBase64, 'base64');
        
        // Save to cache
        const filename = `sd_${Date.now()}.png`;
        const filepath = path.join(CONFIG.AI_CACHE, filename);
        fs.writeFileSync(filepath, imageBuffer);
        
        return {
            success: true,
            imagePath: filepath,
            imageBuffer: imageBuffer
        };
    } catch (error) {
        console.error('Stable Diffusion error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Generate Video dengan Runway/Replicate
async function generateVideo(prompt, duration = 3) {
    try {
        // Using Replicate's Zeroscope (text-to-video)
        const response = await axios.post('https://api.replicate.com/v1/predictions', {
            version: 'anotherjesse/zeroscope-v2-xl:9f747673945c62801b13b84701c783929c0ee784e4748ec062204894dda1a351',
            input: {
                prompt: prompt,
                num_frames: duration * 24, // 24 fps
                fps: 24,
                model: 'xl',
                init_weight: 1,
                guidance_scale: 17.5,
                negative_prompt: 'low quality, distorted, blurry, ugly'
            }
        }, {
            headers: {
                'Authorization': `Token ${CONFIG.REPLICATE_API_TOKEN}`,
                'Content-Type': 'application/json'
            }
        });
        
        const predictionId = response.data.id;
        
        // Poll for result
        let videoUrl = null;
        let attempts = 0;
        const maxAttempts = 60; // 5 minutes timeout
        
        while (!videoUrl && attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
            
            const statusResponse = await axios.get(`https://api.replicate.com/v1/predictions/${predictionId}`, {
                headers: {
                    'Authorization': `Token ${CONFIG.REPLICATE_API_TOKEN}`
                }
            });
            
            if (statusResponse.data.status === 'succeeded') {
                videoUrl = statusResponse.data.output;
            } else if (statusResponse.data.status === 'failed') {
                throw new Error('Video generation failed');
            }
            
            attempts++;
        }
        
        if (!videoUrl) {
            throw new Error('Video generation timeout');
        }
        
        // Download video
        const videoResponse = await axios({
            method: 'GET',
            url: videoUrl,
            responseType: 'arraybuffer'
        });
        
        const filename = `ai_video_${Date.now()}.mp4`;
        const filepath = path.join(CONFIG.AI_CACHE, filename);
        fs.writeFileSync(filepath, videoResponse.data);
        
        return {
            success: true,
            videoPath: filepath,
            videoUrl: videoUrl
        };
    } catch (error) {
        console.error('Video generation error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Image to Image (Edit existing image)
async function editImageAI(imageUrl, prompt) {
    try {
        // Download image first
        const imgResponse = await axios.get(imageUrl, { responseType: 'arraybuffer' });
        const imageBuffer = Buffer.from(imgResponse.data);
        
        // Use OpenAI Image Edit or Stable Diffusion img2img
        const response = await axios.post('https://api.openai.com/v1/images/edits', {
            image: imageBuffer.toString('base64'),
            prompt: prompt,
            n: 1,
            size: '1024x1024'
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        
        return {
            success: true,
            imageUrl: response.data.data[0].url
        };
    } catch (error) {
        console.error('Image edit error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Remove Background AI
async function removeBackground(imageUrl) {
    try {
        // Using remove.bg API or Stable Diffusion inpainting
        const response = await axios.post('https://api.remove.bg/v1.0/removebg', {
            image_url: imageUrl,
            size: 'auto',
            format: 'png'
        }, {
            headers: {
                'X-Api-Key': CONFIG.REMOVEBG_API_KEY,
                'Content-Type': 'application/json'
            },
            responseType: 'arraybuffer'
        });
        
        const imageBuffer = Buffer.from(response.data);
        const filename = `nobg_${Date.now()}.png`;
        const filepath = path.join(CONFIG.AI_CACHE, filename);
        fs.writeFileSync(filepath, imageBuffer);
        
        return {
            success: true,
            imagePath: filepath,
            imageBuffer: imageBuffer
        };
    } catch (error) {
        console.error('Remove BG error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Voice Generation (Text to Speech)
async function generateVoice(text, voice = 'alloy') {
    try {
        const response = await axios.post('https://api.openai.com/v1/audio/speech', {
            model: 'tts-1-hd',
            voice: voice, // alloy, echo, fable, onyx, nova, shimmer
            input: text,
            speed: 1.0
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            responseType: 'arraybuffer'
        });
        
        const filename = `voice_${Date.now()}.mp3`;
        const filepath = path.join(CONFIG.AI_CACHE, filename);
        fs.writeFileSync(filepath, response.data);
        
        return {
            success: true,
            audioPath: filepath
        };
    } catch (error) {
        console.error('Voice generation error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
}

// Analyze Image with Vision API
async function analyzeImage(imageUrl) {
    try {
        const response = await axios.post('https://api.openai.com/v1/chat/completions', {
            model: 'gpt-4-vision-preview',
            messages: [
                {
                    role: 'user',
                    content: [
                        {
                            type: 'text',
                            text: 'Analyze this image in detail. Describe what you see, the style, colors, composition, and any interesting elements.'
                        },
                        {
                            type: 'image_url',
                            image_url: {
                                url: imageUrl
                            }
                        }
                    ]
                }
            ],
            max_tokens: 500
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        
        return {
            success: true,
            analysis: response.data.choices[0].message.content
        };
    } catch (error) {
        console.error('Image analysis error:', error.response?.data || error.message);
        return { success: false, error: error.message };
    }
});

// Load ticket data
let ticketData = { tickets: {}, counter: 0 };
if (fs.existsSync(CONFIG.TICKETS_FILE)) {
    ticketData = JSON.parse(fs.readFileSync(CONFIG.TICKETS_FILE, 'utf-8'));
}

// Load verification data
let verificationData = {};
if (fs.existsSync(CONFIG.PENDING_VERIFICATIONS)) {
    verificationData = JSON.parse(fs.readFileSync(CONFIG.PENDING_VERIFICATIONS, 'utf-8'));
}

function saveTicketData() {
    fs.writeFileSync(CONFIG.TICKETS_FILE, JSON.stringify(ticketData, null, 2));
}

function saveVerificationData() {
    fs.writeFileSync(CONFIG.PENDING_VERIFICATIONS, JSON.stringify(verificationData, null, 2));
}

// Inisialisasi bot
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// ==================== WELCOME CARD ====================

async function createWelcomeCard(member, type = 'welcome') {
    try {
        const canvas = createCanvas(1024, 450);
        const ctx = canvas.getContext('2d');

        // Background gradient
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        if (type === 'welcome') {
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');
        } else {
            gradient.addColorStop(0, '#ff6b6b');
            gradient.addColorStop(1, '#ee5a6f');
        }
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Overlay pattern
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        for (let i = 0; i < 20; i++) {
            ctx.fillRect(i * 60, 0, 30, canvas.height);
        }

        // Avatar circle background
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(512, 150, 90, 0, Math.PI * 2);
        ctx.fill();

        // Load and draw avatar
        const avatar = await loadImage(
            member.user.displayAvatarURL({ extension: 'png', size: 256 })
        );
        ctx.save();
        ctx.beginPath();
        ctx.arc(512, 150, 80, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(avatar, 432, 70, 160, 160);
        ctx.restore();

        // Avatar border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(512, 150, 80, 0, Math.PI * 2);
        ctx.stroke();

        // Text
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';

        // Title
        ctx.font = 'bold 48px Arial';
        const title = type === 'welcome' ? 'WELCOME!' : 'GOODBYE!';
        ctx.fillText(title, 512, 280);

        // Username
        ctx.font = 'bold 40px Arial';
        const username = member.user.username;
        ctx.fillText(username, 512, 335);

        // Member count
        ctx.font = '28px Arial';
        const memberText = type === 'welcome' 
            ? `Member #${member.guild.memberCount}` 
            : `${member.guild.memberCount} members left`;
        ctx.fillText(memberText, 512, 380);

        // Additional text for welcome
        if (type === 'welcome') {
            ctx.font = '22px Arial';
            ctx.fillText('Welcome to the server!', 512, 415);
        }

        return canvas.toBuffer();
    } catch (error) {
        console.error('Error creating welcome card:', error);
        return null;
    }
}

// ==================== TIKTOK VERIFICATION ====================

async function checkTikTokFollower(username, targetUsername) {
    try {
        // Method 1: Using TikTok API (requires API key)
        if (CONFIG.TIKTOK_API_KEY) {
            const response = await axios.get(`https://api.tiktok.com/v1/user/following/`, {
                params: {
                    username: username,
                    target: targetUsername
                },
                headers: {
                    'Authorization': `Bearer ${CONFIG.TIKTOK_API_KEY}`
                }
            });
            
            return response.data.isFollowing || false;
        }
        
        // Method 2: Manual verification (user uploads screenshot)
        return 'manual';
    } catch (error) {
        console.error('TikTok check error:', error.message);
        return 'manual';
    }
}

async function sendVerificationRequest(member) {
    try {
        const embed = new EmbedBuilder()
            .setColor('#ff0050')
            .setTitle('ðŸŽµ TikTok Verification Required')
            .setDescription(`Halo ${member}! Untuk mendapatkan role verified, kamu harus follow TikTok kami terlebih dahulu.`)
            .addFields(
                { name: 'ðŸ“± TikTok Account', value: `[@${CONFIG.TIKTOK_USERNAME}](${CONFIG.TIKTOK_URL})` },
                { name: 'ðŸ“ Cara Verifikasi', value: '1. Follow TikTok kami\n2. Klik tombol "Verify Follow" di bawah\n3. Upload screenshot bukti follow\n4. Tunggu verifikasi dari staff' }
            )
            .setThumbnail('https://cdn-icons-png.flaticon.com/512/3046/3046121.png')
            .setFooter({ text: 'Verifikasi diperlukan untuk akses penuh' })
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setLabel('Open TikTok')
                    .setURL(CONFIG.TIKTOK_URL)
                    .setStyle(ButtonStyle.Link)
                    .setEmoji('ðŸ”—'),
                new ButtonBuilder()
                    .setCustomId('verify_tiktok')
                    .setLabel('Verify Follow')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('âœ…')
            );

        await member.send({ embeds: [embed], components: [buttons] }).catch(() => {
            console.log(`Cannot send DM to ${member.user.tag}`);
        });
    } catch (error) {
        console.error('Send verification error:', error);
    }
}

// ==================== WELCOME/GOODBYE EVENTS ====================

client.on('guildMemberAdd', async (member) => {
    try {
        const welcomeChannel = member.guild.channels.cache.get(CONFIG.WELCOME_CHANNEL_ID);
        if (!welcomeChannel) return;

        // Create welcome card
        const cardBuffer = await createWelcomeCard(member, 'welcome');

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('ðŸŽ‰ Welcome to the Server!')
            .setDescription(`Hey ${member}, welcome to **${member.guild.name}**!`)
            .addFields(
                { name: 'ðŸ“œ Read Rules', value: `Please read the rules in <#${CONFIG.RULES_CHANNEL_ID}>`, inline: true },
                { name: 'ðŸŽ­ Get Roles', value: `Get your roles in <#${CONFIG.ROLES_CHANNEL_ID}>`, inline: true }
            )
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `Member #${member.guild.memberCount}` })
            .setTimestamp();

        const attachment = cardBuffer ? new AttachmentBuilder(cardBuffer, { name: 'welcome.png' }) : null;
        
        if (attachment) {
            embed.setImage('attachment://welcome.png');
            await welcomeChannel.send({ content: `${member}`, embeds: [embed], files: [attachment] });
        } else {
            await welcomeChannel.send({ content: `${member}`, embeds: [embed] });
        }

        // Send TikTok verification request via DM
        setTimeout(() => {
            sendVerificationRequest(member);
        }, 3000);

    } catch (error) {
        console.error('Welcome event error:', error);
    }
});

client.on('guildMemberRemove', async (member) => {
    try {
        const welcomeChannel = member.guild.channels.cache.get(CONFIG.WELCOME_CHANNEL_ID);
        if (!welcomeChannel) return;

        const cardBuffer = await createWelcomeCard(member, 'goodbye');

        const embed = new EmbedBuilder()
            .setColor('#ff0000')
            .setTitle('ðŸ‘‹ Goodbye!')
            .setDescription(`**${member.user.tag}** has left the server.`)
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `${member.guild.memberCount} members left` })
            .setTimestamp();

        const attachment = cardBuffer ? new AttachmentBuilder(cardBuffer, { name: 'goodbye.png' }) : null;

        if (attachment) {
            embed.setImage('attachment://goodbye.png');
            await welcomeChannel.send({ embeds: [embed], files: [attachment] });
        } else {
            await welcomeChannel.send({ embeds: [embed] });
        }

    } catch (error) {
        console.error('Goodbye event error:', error);
    }
});

// ==================== MEDIA DOWNLOADER ====================

async function downloadMediaTikTok(url) {
    try {
        const response = await axios.get(`https://tikwm.com/api/`, {
            params: { url: url, hd: 1 }
        });

        if (response.data.code === 0) {
            return {
                success: true,
                title: response.data.data.title,
                videoUrl: response.data.data.play,
                hdVideoUrl: response.data.data.hdplay || response.data.data.play,
                thumbnail: response.data.data.cover
            };
        }
        return { success: false };
    } catch (error) {
        console.error('TikTok download error:', error.message);
        return { success: false };
    }
}

async function downloadMediaInstagram(url) {
    try {
        const response = await axios.post('https://v3.saveig.app/api/ajaxSearch', 
            `q=${encodeURIComponent(url)}&t=media&lang=en`,
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        if (response.data && response.data.data) {
            return { success: true, data: response.data.data };
        }
        return { success: false };
    } catch (error) {
        console.error('Instagram download error:', error.message);
        return { success: false };
    }
}

// ==================== HD IMAGE/VIDEO UPSCALER ====================

async function upscaleImage(imageUrl) {
    try {
        // Download gambar original
        const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
        const imageBuffer = Buffer.from(response.data);

        // Load image dengan Canvas
        const img = await loadImage(imageBuffer);
        
        // Upscale 2x dengan high quality interpolation
        const targetWidth = img.width * 2;
        const targetHeight = img.height * 2;
        
        const canvas = createCanvas(targetWidth, targetHeight);
        const ctx = canvas.getContext('2d');
        
        // Enable high quality rendering (seperti iPhone)
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Draw dengan antialiasing
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        
        // Apply sharpening filter
        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
        const sharpened = applySharpeningFilter(imageData);
        ctx.putImageData(sharpened, 0, 0);
        
        // Apply iPhone-style color enhancement
        applyColorEnhancement(ctx, targetWidth, targetHeight);
        
        return {
            success: true,
            buffer: canvas.toBuffer('image/png'),
            width: targetWidth,
            height: targetHeight
        };
    } catch (error) {
        console.error('Image upscale error:', error.message);
        return { success: false, error: error.message };
    }
}

function applySharpeningFilter(imageData) {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    
    // Sharpening kernel (Unsharp Mask)
    const kernel = [
        0, -1, 0,
        -1, 5, -1,
        0, -1, 0
    ];
    
    const output = new Uint8ClampedArray(data.length);
    
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            for (let c = 0; c < 3; c++) {
                let sum = 0;
                for (let ky = -1; ky <= 1; ky++) {
                    for (let kx = -1; kx <= 1; kx++) {
                        const idx = ((y + ky) * width + (x + kx)) * 4 + c;
                        const kernelIdx = (ky + 1) * 3 + (kx + 1);
                        sum += data[idx] * kernel[kernelIdx];
                    }
                }
                const idx = (y * width + x) * 4 + c;
                output[idx] = Math.min(255, Math.max(0, sum));
            }
            // Copy alpha channel
            const idx = (y * width + x) * 4 + 3;
            output[idx] = data[idx];
        }
    }
    
    return new ImageData(output, width, height);
}

function applyColorEnhancement(ctx, width, height) {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    // iPhone-style color enhancement
    for (let i = 0; i < data.length; i += 4) {
        // Enhance saturation (15%)
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        data[i] = Math.min(255, avg + (data[i] - avg) * 1.15);
        data[i + 1] = Math.min(255, avg + (data[i + 1] - avg) * 1.15);
        data[i + 2] = Math.min(255, avg + (data[i + 2] - avg) * 1.15);
        
        // Enhance contrast slightly (5%)
        data[i] = Math.min(255, (data[i] - 128) * 1.05 + 128);
        data[i + 1] = Math.min(255, (data[i + 1] - 128) * 1.05 + 128);
        data[i + 2] = Math.min(255, (data[i + 2] - 128) * 1.05 + 128);
    }
    
    ctx.putImageData(imageData, 0, 0);
}

async function upscaleVideo(videoUrl) {
    try {
        // Download video
        const videoPath = path.join(CONFIG.TEMP_DIR, `video_${Date.now()}.mp4`);
        const outputPath = path.join(CONFIG.TEMP_DIR, `hd_${Date.now()}.mp4`);
        
        // Download video file
        const response = await axios({
            method: 'GET',
            url: videoUrl,
            responseType: 'stream'
        });
        
        const writer = fs.createWriteStream(videoPath);
        response.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
        
        // Upscale video menggunakan FFmpeg dengan high quality settings
        // iPhone-style: High bitrate, h.264 codec, yuv420p pixel format
        const ffmpegCommand = `ffmpeg -i "${videoPath}" \
            -vf "scale=iw*2:ih*2:flags=lanczos,unsharp=5:5:1.0:5:5:0.0" \
            -c:v libx264 \
            -preset slow \
            -crf 18 \
            -profile:v high \
            -level 4.2 \
            -pix_fmt yuv420p \
            -movflags +faststart \
            -c:a aac \
            -b:a 192k \
            -ar 48000 \
            "${outputPath}"`;
        
        await execPromise(ffmpegCommand);
        
        // Cleanup original
        fs.unlinkSync(videoPath);
        
        return {
            success: true,
            path: outputPath,
            size: fs.statSync(outputPath).size
        };
    } catch (error) {
        console.error('Video upscale error:', error.message);
        return { success: false, error: error.message };
    }
}

async function enhanceVideoQuality(inputPath, outputPath) {
    try {
        // iPhone Pro Max style video enhancement
        const command = `ffmpeg -i "${inputPath}" \
            -vf "eq=contrast=1.05:brightness=0.02:saturation=1.15,unsharp=5:5:1.0:5:5:0.0" \
            -c:v libx264 \
            -preset slow \
            -crf 16 \
            -profile:v high \
            -level 5.1 \
            -pix_fmt yuv420p \
            -color_primaries bt709 \
            -color_trc bt709 \
            -colorspace bt709 \
            -movflags +faststart \
            -c:a aac \
            -b:a 256k \
            -ar 48000 \
            "${outputPath}"`;
        
        await execPromise(command);
        
        return { success: true };
    } catch (error) {
        console.error('Video enhancement error:', error.message);
        return { success: false, error: error.message };
    }
}

// ==================== VERCEL DEPLOYMENT ====================

async function createVercelProject(projectName, template = 'nextjs') {
    try {
        const projectPath = path.join(CONFIG.PROJECTS_DIR, projectName);
        
        if (!fs.existsSync(projectPath)) {
            fs.mkdirSync(projectPath, { recursive: true });
        }

        let files = {};
        
        if (template === 'html') {
            files = {
                'index.html': `<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${projectName}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            color: white;
        }
        .container {
            text-align: center;
            padding: 2rem;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        }
        h1 { font-size: 3rem; margin-bottom: 1rem; }
        p { font-size: 1.2rem; opacity: 0.9; }
        .btn {
            margin-top: 2rem;
            padding: 1rem 2rem;
            background: white;
            color: #667eea;
            border: none;
            border-radius: 50px;
            font-size: 1rem;
            cursor: pointer;
            transition: transform 0.2s;
        }
        .btn:hover { transform: scale(1.05); }
    </style>
</head>
<body>
    <div class="container">
        <h1>ðŸš€ ${projectName}</h1>
        <p>Website Anda sudah live di Vercel!</p>
        <p>Dibuat dengan Discord Bot</p>
        <button class="btn" onclick="alert('Hello from ${projectName}!')">Click Me!</button>
    </div>
</body>
</html>`,
                'vercel.json': JSON.stringify({ version: 2, builds: [{ src: "index.html", use: "@vercel/static" }] }, null, 2)
            };
        } else if (template === 'nextjs') {
            files = {
                'package.json': JSON.stringify({
                    name: projectName,
                    version: "1.0.0",
                    scripts: { dev: "next dev", build: "next build", start: "next start" },
                    dependencies: { next: "14.0.0", react: "18.2.0", "react-dom": "18.2.0" }
                }, null, 2),
                'pages/index.js': `export default function Home() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      fontFamily: 'system-ui'
    }}>
      <h1 style={{ fontSize: '4rem', marginBottom: '1rem' }}>ðŸš€ ${projectName}</h1>
      <p style={{ fontSize: '1.5rem' }}>Next.js App deployed via Discord Bot</p>
    </div>
  );
}`
            };
        }

        for (const [filename, content] of Object.entries(files)) {
            const filePath = path.join(projectPath, filename);
            const fileDir = path.dirname(filePath);
            
            if (!fs.existsSync(fileDir)) {
                fs.mkdirSync(fileDir, { recursive: true });
            }
            
            fs.writeFileSync(filePath, content);
        }

        return { success: true, projectPath };
    } catch (error) {
        console.error('Create project error:', error);
        return { success: false, error: error.message };
    }
}

async function deployToVercelAPI(projectPath, projectName) {
    try {
        const files = [];
        
        function readDirectory(dir, baseDir = dir) {
            const items = fs.readdirSync(dir);
            
            items.forEach(item => {
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
                    readDirectory(fullPath, baseDir);
                } else if (stat.isFile()) {
                    const relativePath = path.relative(baseDir, fullPath);
                    const content = fs.readFileSync(fullPath, 'utf-8');
                    files.push({ file: relativePath, data: content });
                }
            });
        }
        
        readDirectory(projectPath);

        const response = await axios.post('https://api.vercel.com/v13/deployments', {
            name: projectName,
            files: files,
            projectSettings: { framework: null }
        }, {
            headers: {
                'Authorization': `Bearer ${CONFIG.VERCEL_TOKEN}`,
                'Content-Type': 'application/json'
            }
        });

        return {
            success: true,
            url: `https://${response.data.url}`,
            deploymentId: response.data.id
        };
    } catch (error) {
        console.error('Vercel API deploy error:', error.response?.data || error.message);
        return { success: false, error: error.response?.data?.error?.message || error.message };
    }
}

// ==================== TICKET SYSTEM ====================

async function createTicketChannel(guild, user, ticketType) {
    try {
        ticketData.counter++;
        const ticketNumber = ticketData.counter.toString().padStart(4, '0');
        const channelName = `ticket-${ticketNumber}`;

        const emoji = ticketType === 'beli' ? 'ðŸ›’' : 'â“';
        const typeText = ticketType === 'beli' ? 'Pembelian' : 'Pertanyaan';

        const channel = await guild.channels.create({
            name: channelName,
            type: ChannelType.GuildText,
            parent: CONFIG.TICKET_CATEGORY_ID || null,
            permissionOverwrites: [
                {
                    id: guild.id,
                    deny: [PermissionFlagsBits.ViewChannel]
                },
                {
                    id: user.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory,
                        PermissionFlagsBits.AttachFiles
                    ]
                },
                {
                    id: CONFIG.STAFF_ROLE_ID,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory,
                        PermissionFlagsBits.ManageMessages
                    ]
                }
            ]
        });

        ticketData.tickets[channel.id] = {
            ticketNumber: ticketNumber,
            userId: user.id,
            type: ticketType,
            status: 'open',
            createdAt: new Date().toISOString()
        };
        saveTicketData();

        const embed = new EmbedBuilder()
            .setColor(ticketType === 'beli' ? '#00ff00' : '#0099ff')
            .setTitle(`${emoji} Ticket #${ticketNumber} - ${typeText}`)
            .setDescription(`Halo ${user}! Terima kasih telah membuat ticket.\n\n**Tipe Ticket:** ${typeText}\n\nStaff kami akan segera membantu Anda.`)
            .addFields(
                { name: 'ðŸ“‹ Informasi', value: 'Jelaskan kebutuhan Anda dengan detail.' },
                { name: 'â±ï¸ Response Time', value: 'Staff akan merespon dalam 5-30 menit.' }
            )
            .setFooter({ text: `User ID: ${user.id}` })
            .setTimestamp();

        const closeButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('ticket_close')
                    .setLabel('Tutup Ticket')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('ðŸ”’'),
                new ButtonBuilder()
                    .setCustomId('ticket_claim')
                    .setLabel('Claim Ticket')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('âœ‹')
            );

        await channel.send({ 
            content: `${user} | <@&${CONFIG.STAFF_ROLE_ID}>`,
            embeds: [embed], 
            components: [closeButton] 
        });

        return { success: true, channel, ticketNumber };
    } catch (error) {
        console.error('Create ticket error:', error);
        return { success: false, error: error.message };
    }
}

async function closeTicket(channel, closedBy) {
    try {
        const ticketInfo = ticketData.tickets[channel.id];
        
        if (!ticketInfo) {
            return { success: false, error: 'Ticket tidak ditemukan' };
        }

        ticketInfo.status = 'closed';
        ticketInfo.closedBy = closedBy.id;
        ticketInfo.closedAt = new Date().toISOString();
        saveTicketData();

        const embed = new EmbedBuilder()
            .setColor('#ff0000')
            .setTitle('ðŸ”’ Ticket Ditutup')
            .setDescription(`Ticket ini ditutup oleh ${closedBy}`)
            .addFields(
                { name: 'Ticket Number', value: `#${ticketInfo.ticketNumber}`, inline: true },
                { name: 'Tipe', value: ticketInfo.type, inline: true }
            )
            .setFooter({ text: 'Channel akan dihapus dalam 10 detik' })
            .setTimestamp();

        await channel.send({ embeds: [embed] });

        setTimeout(async () => {
            try {
                await channel.delete();
                delete ticketData.tickets[channel.id];
                saveTicketData();
            } catch (err) {
                console.error('Error deleting channel:', err);
            }
        }, 10000);

        return { success: true };
    } catch (error) {
        console.error('Close ticket error:', error);
        return { success: false, error: error.message };
    }
}

// ==================== BOT EVENTS ====================

client.once('ready', () => {
    console.log(`âœ… Bot siap! Login sebagai ${client.user.tag}`);
    client.user.setActivity('!help untuk bantuan');
});

// Handle Interactions
client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton()) {
        const { customId, user, channel } = interaction;

        // Ticket Buttons
        if (customId === 'ticket_beli' || customId === 'ticket_nanya') {
            await interaction.deferReply({ ephemeral: true });
            
            const ticketType = customId === 'ticket_beli' ? 'beli' : 'nanya';
            const result = await createTicketChannel(interaction.guild, user, ticketType);
            
            if (result.success) {
                await interaction.editReply({
                    content: `âœ… Ticket #${result.ticketNumber} berhasil dibuat! ${result.channel}`,
                    ephemeral: true
                });
            } else {
                await interaction.editReply({
                    content: `âŒ Gagal membuat ticket: ${result.error}`,
                    ephemeral: true
                });
            }
        }

        if (customId === 'ticket_close') {
            const ticketInfo = ticketData.tickets[channel.id];
            
            if (!ticketInfo) {
                return interaction.reply({ content: 'âŒ Ini bukan channel ticket!', ephemeral: true });
            }

            const isOwner = ticketInfo.userId === user.id;
            const isStaff = interaction.member.roles.cache.has(CONFIG.STAFF_ROLE_ID);

            if (!isOwner && !isStaff) {
                return interaction.reply({ content: 'âŒ Anda tidak memiliki izin!', ephemeral: true });
            }

            await interaction.reply('ðŸ”’ Menutup ticket...');
            await closeTicket(channel, user);
        }

        if (customId === 'ticket_claim') {
            const ticketInfo = ticketData.tickets[channel.id];
            
            if (!ticketInfo) {
                return interaction.reply({ content: 'âŒ Ini bukan channel ticket!', ephemeral: true });
            }

            if (ticketInfo.claimedBy) {
                return interaction.reply({ 
                    content: `âŒ Ticket sudah di-claim oleh <@${ticketInfo.claimedBy}>`, 
                    ephemeral: true 
                });
            }

            ticketInfo.claimedBy = user.id;
            ticketInfo.claimedAt = new Date().toISOString();
            saveTicketData();

            const embed = new EmbedBuilder()
                .setColor('#ffaa00')
                .setDescription(`âœ‹ **${user} mengambil ticket ini!**`)
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        }

        // TikTok Verification
        if (customId === 'verify_tiktok') {
            await interaction.deferReply({ ephemeral: true });

            verificationData[user.id] = {
                userId: user.id,
                status: 'pending',
                timestamp: new Date().toISOString()
            };
            saveVerificationData();

            const embed = new EmbedBuilder()
                .setColor('#ff0050')
                .setTitle('ðŸ“¸ Upload Bukti Follow')
                .setDescription(`Silakan upload screenshot bukti bahwa kamu sudah follow [@${CONFIG.TIKTOK_USERNAME}](${CONFIG.TIKTOK_URL})`)
                .addFields(
                    { name: 'ðŸ“ Cara Upload', value: '1. Screenshot profil TikTok kamu yang menunjukkan sudah follow\n2. Upload gambar di channel ini\n3. Tag bot dengan mention: <@${client.user.id}> verify' }
                )
                .setFooter({ text: 'Staff akan verifikasi dalam 1-24 jam' });

            await interaction.editReply({ embeds: [embed] });
        }
    }
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Check for verification image upload
    if (message.mentions.has(client.user) && message.content.toLowerCase().includes('verify')) {
        if (message.attachments.size > 0 && verificationData[message.author.id]) {
            const attachment = message.attachments.first();
            
            if (attachment.contentType?.startsWith('image/')) {
                verificationData[message.author.id].status = 'submitted';
                verificationData[message.author.id].proofUrl = attachment.url;
                saveVerificationData();

                const embed = new EmbedBuilder()
                    .setColor('#ffaa00')
                    .setTitle('â³ Verifikasi Diterima')
                    .setDescription(`Screenshot kamu sudah diterima! Staff akan verifikasi segera.`)
                    .setImage(attachment.url)
                    .setFooter({ text: 'Tunggu verifikasi dari staff' });

                await message.reply({ embeds: [embed] });

                // Notify staff
                const staffChannel = message.guild.channels.cache.get(CONFIG.WELCOME_CHANNEL_ID);
                if (staffChannel) {
                    const staffEmbed = new EmbedBuilder()
                        .setColor('#0099ff')
                        .setTitle('ðŸ”” New TikTok Verification')
                        .setDescription(`${message.author} submitted verification proof`)
                        .addFields(
                            { name: 'User', value: `${message.author.tag}`, inline: true },
                            { name: 'User ID', value: message.author.id, inline: true }
                        )
                        .setImage(attachment.url)
                        .setFooter({ text: 'Use: !approve <userID> or !reject <userID>' });

                    await staffChannel.send({ content: `<@&${CONFIG.STAFF_ROLE_ID}>`, embeds: [staffEmbed] });
                }
            }
        }
        return;
    }

    if (!message.content.startsWith(CONFIG.PREFIX)) return;

    const args = message.content.slice(CONFIG.PREFIX.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // ===== COMMAND: HELP =====
    if (command === 'help') {
        const helpEmbed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('ðŸ¤– Multi-Purpose Discord Bot')
            .setDescription('Bot lengkap dengan berbagai fitur!')
            .addFields(
                { 
                    name: 'ðŸ‘‹ Welcome/Goodbye', 
                    value: 'Otomatis menyambut member baru dengan card keren!' 
                },
                { 
                    name: 'ðŸŽ« Ticket System', 
                    value: '`!ticket` - Buat ticket\n`!ticketpanel` - Setup panel (Admin)\n`!tickets` - List ticket aktif' 
                },
                { 
                    name: 'ðŸŽµ TikTok Verification', 
                    value: '`!verify` - Verifikasi follow TikTok\n`!approve <userID>` - Approve user (Staff)\n`!reject <userID>` - Reject user (Staff)' 
                },
                { 
                    name: 'ðŸ‘‘ Role Management', 
                    value: '`!giverole <@user> <@role>` - Beri role (Admin)\n`!removerole <@user> <@role>` - Hapus role (Admin)' 
                },
                { 
                    name: 'ðŸ“¥ Media Downloader', 
                    value: '`!download <url>` - Download TikTok/Instagram\n`!dl <url> hd` - Download HD version' 
                },
                { 
                    name: 'âœ¨ HD Enhancement', 
                    value: '`!hdimage <url>` - Upscale gambar 2x HD\n`!hdvideo <url>` - Upscale video HD\n`!enhance` - Info HD features' 
                },
                { 
                    name: 'ðŸš€ Vercel Deploy', 
                    value: '`!deploy <nama> [template]` - Deploy website\n`!deploylist` - List deployments' 
                }
            )
            .setFooter({ text: 'Prefix: ' + CONFIG.PREFIX + ' | iPhone Quality HD Processing' });

        return message.reply({ embeds: [helpEmbed] });
    }

    // ===== COMMAND: SETUP WELCOME =====
    if (command === 'setupwelcome') {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply('âŒ Hanya admin yang bisa setup welcome!');
        }

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('âœ… Welcome System Aktif')
            .setDescription('Welcome/Goodbye system sudah diaktifkan!')
            .addFields(
                { name: 'Welcome Channel', value: `<#${CONFIG.WELCOME_CHANNEL_ID}>` },
                { name: 'Rules Channel', value: `<#${CONFIG.RULES_CHANNEL_ID}>` },
                { name: 'Roles Channel', value: `<#${CONFIG.ROLES_CHANNEL_ID}>` }
            )
            .setFooter({ text: 'Bot akan otomatis menyambut member baru' });

        return message.reply({ embeds: [embed] });
    }

    // ===== COMMAND: VERIFY TIKTOK =====
    if (command === 'verify') {
        const embed = new EmbedBuilder()
            .setColor('#ff0050')
            .setTitle('ðŸŽµ TikTok Verification')
            .setDescription(`Untuk mendapat akses penuh, follow TikTok kami!`)
            .addFields(
                { name: 'ðŸ“± TikTok', value: `[@${CONFIG.TIKTOK_USERNAME}](${CONFIG.TIKTOK_URL})` },
                { name: 'âœ… Langkah Verifikasi', value: '1. Follow TikTok kami\n2. Screenshot profil yang menunjukkan sudah follow\n3. Upload screenshot di sini\n4. Tag bot: <@' + client.user.id + '> verify' }
            )
            .setThumbnail('https://cdn-icons-png.flaticon.com/512/3046/3046121.png');

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setLabel('Open TikTok')
                    .setURL(CONFIG.TIKTOK_URL)
                    .setStyle(ButtonStyle.Link)
                    .setEmoji('ðŸ”—')
            );

        return message.reply({ embeds: [embed], components: [buttons] });
    }

    // ===== COMMAND: APPROVE VERIFICATION (STAFF ONLY) =====
    if (command === 'approve') {
        const isStaff = message.member.roles.cache.has(CONFIG.STAFF_ROLE_ID) || 
                        message.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!isStaff) {
            return message.reply('âŒ Hanya staff yang bisa approve verifikasi!');
        }

        const userId = args[0]?.replace(/[<@!>]/g, '');
        if (!userId) {
            return message.reply('âŒ Mention user atau masukkan ID! Contoh: `!approve @user` atau `!approve 123456789`');
        }

        if (!verificationData[userId]) {
            return message.reply('âŒ User ini belum submit verifikasi!');
        }

        try {
            const member = await message.guild.members.fetch(userId);
            const verifiedRole = message.guild.roles.cache.get(CONFIG.VERIFIED_ROLE_ID);

            if (!verifiedRole) {
                return message.reply('âŒ Verified role tidak ditemukan! Setup role terlebih dahulu.');
            }

            await member.roles.add(verifiedRole);

            verificationData[userId].status = 'approved';
            verificationData[userId].approvedBy = message.author.id;
            verificationData[userId].approvedAt = new Date().toISOString();
            saveVerificationData();

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('âœ… Verifikasi Disetujui')
                .setDescription(`${member} telah diverifikasi dan mendapat role ${verifiedRole}`)
                .setFooter({ text: `Approved by ${message.author.tag}` })
                .setTimestamp();

            await message.reply({ embeds: [embed] });

            // Notify user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor('#00ff00')
                    .setTitle('ðŸŽ‰ Verifikasi Berhasil!')
                    .setDescription(`Selamat! Verifikasi TikTok kamu sudah disetujui.\n\nKamu sekarang punya akses penuh ke server!`)
                    .addFields({ name: 'Role Diberikan', value: verifiedRole.name })
                    .setTimestamp();

                await member.send({ embeds: [dmEmbed] });
            } catch (err) {
                console.log('Cannot send DM to user');
            }

        } catch (error) {
            console.error('Approve error:', error);
            return message.reply('âŒ Gagal approve user. Pastikan user ada di server.');
        }
    }

    // ===== COMMAND: REJECT VERIFICATION (STAFF ONLY) =====
    if (command === 'reject') {
        const isStaff = message.member.roles.cache.has(CONFIG.STAFF_ROLE_ID) || 
                        message.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!isStaff) {
            return message.reply('âŒ Hanya staff yang bisa reject verifikasi!');
        }

        const userId = args[0]?.replace(/[<@!>]/g, '');
        const reason = args.slice(1).join(' ') || 'Screenshot tidak valid';

        if (!userId) {
            return message.reply('âŒ Mention user! Contoh: `!reject @user <alasan>`');
        }

        if (!verificationData[userId]) {
            return message.reply('âŒ User ini belum submit verifikasi!');
        }

        try {
            const member = await message.guild.members.fetch(userId);

            verificationData[userId].status = 'rejected';
            verificationData[userId].rejectedBy = message.author.id;
            verificationData[userId].rejectedAt = new Date().toISOString();
            verificationData[userId].reason = reason;
            saveVerificationData();

            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('âŒ Verifikasi Ditolak')
                .setDescription(`Verifikasi ${member} ditolak`)
                .addFields({ name: 'Alasan', value: reason })
                .setFooter({ text: `Rejected by ${message.author.tag}` })
                .setTimestamp();

            await message.reply({ embeds: [embed] });

            // Notify user
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('âŒ Verifikasi Ditolak')
                    .setDescription(`Maaf, verifikasi TikTok kamu ditolak.`)
                    .addFields(
                        { name: 'Alasan', value: reason },
                        { name: 'Cara Submit Ulang', value: 'Gunakan command `!verify` untuk submit ulang dengan screenshot yang benar.' }
                    )
                    .setTimestamp();

                await member.send({ embeds: [dmEmbed] });
            } catch (err) {
                console.log('Cannot send DM to user');
            }

        } catch (error) {
            console.error('Reject error:', error);
            return message.reply('âŒ Gagal reject user.');
        }
    }

    // ===== COMMAND: GIVE ROLE (OWNER/ADMIN ONLY) =====
    if (command === 'giverole') {
        const isOwner = message.author.id === CONFIG.OWNER_ID;
        const isAdmin = message.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!isOwner && !isAdmin) {
            return message.reply('âŒ Hanya Owner/Admin yang bisa memberi role!');
        }

        const targetUser = message.mentions.members.first();
        const role = message.mentions.roles.first();

        if (!targetUser || !role) {
            return message.reply('âŒ Mention user dan role! Contoh: `!giverole @user @role`');
        }

        try {
            await targetUser.roles.add(role);

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('âœ… Role Diberikan')
                .setDescription(`${targetUser} mendapat role ${role}`)
                .setFooter({ text: `By ${message.author.tag}` })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Give role error:', error);
            return message.reply('âŒ Gagal memberi role. Pastikan bot memiliki permission yang cukup.');
        }
    }

    // ===== COMMAND: REMOVE ROLE (OWNER/ADMIN ONLY) =====
    if (command === 'removerole') {
        const isOwner = message.author.id === CONFIG.OWNER_ID;
        const isAdmin = message.member.permissions.has(PermissionFlagsBits.Administrator);

        if (!isOwner && !isAdmin) {
            return message.reply('âŒ Hanya Owner/Admin yang bisa hapus role!');
        }

        const targetUser = message.mentions.members.first();
        const role = message.mentions.roles.first();

        if (!targetUser || !role) {
            return message.reply('âŒ Mention user dan role! Contoh: `!removerole @user @role`');
        }

        try {
            await targetUser.roles.remove(role);

            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('ðŸ—‘ï¸ Role Dihapus')
                .setDescription(`Role ${role} dihapus dari ${targetUser}`)
                .setFooter({ text: `By ${message.author.tag}` })
                .setTimestamp();

            return message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Remove role error:', error);
            return message.reply('âŒ Gagal menghapus role.');
        }
    }

    // ===== COMMAND: TICKET PANEL =====
    if (command === 'ticketpanel') {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply('âŒ Hanya admin yang bisa setup ticket panel!');
        }

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('ðŸŽ« Ticket Support System')
            .setDescription('Butuh bantuan? Buat ticket sesuai kebutuhan Anda!')
            .addFields(
                { 
                    name: 'ðŸ›’ Ticket Pembelian', 
                    value: 'Untuk membeli produk/jasa, tanya harga, atau diskusi pembelian' 
                },
                { 
                    name: 'â“ Ticket Pertanyaan', 
                    value: 'Untuk pertanyaan umum, support, atau bantuan lainnya' 
                }
            )
            .setFooter({ text: 'Klik tombol di bawah untuk membuat ticket' });

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('ticket_beli')
                    .setLabel('Beli / Pembelian')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('ðŸ›’'),
                new ButtonBuilder()
                    .setCustomId('ticket_nanya')
                    .setLabel('Nanya / Pertanyaan')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('â“')
            );

        await message.channel.send({ embeds: [embed], components: [buttons] });
        await message.delete().catch(() => {});
    }

    // ===== COMMAND: TICKET =====
    if (command === 'ticket') {
        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('ðŸŽ« Buat Ticket Baru')
            .setDescription('Pilih tipe ticket yang sesuai:');

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('ticket_beli')
                    .setLabel('Beli')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('ðŸ›’'),
                new ButtonBuilder()
                    .setCustomId('ticket_nanya')
                    .setLabel('Nanya')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('â“')
            );

        return message.reply({ embeds: [embed], components: [buttons] });
    }

    // ===== COMMAND: TICKETS LIST =====
    if (command === 'tickets') {
        const activeTickets = Object.entries(ticketData.tickets).filter(([_, t]) => t.status === 'open');

        if (activeTickets.length === 0) {
            return message.reply('ðŸ“‹ Tidak ada ticket aktif saat ini.');
        }

        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('ðŸ“‹ Daftar Ticket Aktif')
            .setDescription(activeTickets.map(([channelId, ticket]) => {
                const channel = message.guild.channels.cache.get(channelId);
                const claimedText = ticket.claimedBy ? `âœ‹ <@${ticket.claimedBy}>` : 'â³ Belum di-claim';
                return `**#${ticket.ticketNumber}** | ${channel} | ${ticket.type === 'beli' ? 'ðŸ›’' : 'â“'} | ${claimedText}`;
            }).join('\n'))
            .setFooter({ text: `Total: ${activeTickets.length} ticket` });

        return message.reply({ embeds: [embed] });
    }

    // ===== COMMAND: DOWNLOAD =====
    if (command === 'download' || command === 'dl') {
        if (args.length === 0) {
            return message.reply('âŒ Sertakan URL! Contoh: `!dl https://tiktok.com/...`');
        }

        const url = args[0];
        const wantHD = args.includes('hd') || args.includes('HD');
        
        const loadingMsg = await message.reply('â³ Mengunduh media...');

        try {
            let result;
            
            if (url.includes('tiktok.com')) {
                result = await downloadMediaTikTok(url);
            } else if (url.includes('instagram.com')) {
                result = await downloadMediaInstagram(url);
            } else {
                return loadingMsg.edit('âŒ Platform tidak didukung! Gunakan TikTok atau Instagram.');
            }

            if (!result.success) {
                return loadingMsg.edit('âŒ Gagal mengunduh. Pastikan URL valid dan konten publik.');
            }

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('âœ… Media berhasil diunduh!')
                .setDescription(result.title || 'Download berhasil')
                .addFields(
                    { name: 'Link Download', value: result.hdVideoUrl || result.videoUrl || 'Lihat data' },
                    { name: 'ðŸ’¡ Tip', value: 'Gunakan `!dl <url> hd` untuk versi HD!' }
                );

            if (wantHD) {
                embed.addFields({ name: 'ðŸŽ¨ HD Processing', value: 'Video akan di-enhance dengan kualitas iPhone Pro Max!' });
            }

            await loadingMsg.edit({ content: null, embeds: [embed] });
        } catch (error) {
            console.error('Download error:', error);
            await loadingMsg.edit('âŒ Terjadi kesalahan saat mengunduh.');
        }
    }

    // ===== COMMAND: HD IMAGE =====
    if (command === 'hdimage' || command === 'hd') {
        if (message.attachments.size === 0 && args.length === 0) {
            return message.reply('âŒ Upload gambar atau sertakan URL! Contoh: `!hdimage <url>` atau upload gambar + `!hdimage`');
        }

        const loadingMsg = await message.reply('â³ Memproses gambar ke HD...');

        try {
            let imageUrl;
            
            if (message.attachments.size > 0) {
                const attachment = message.attachments.first();
                if (!attachment.contentType?.startsWith('image/')) {
                    return loadingMsg.edit('âŒ File harus berupa gambar!');
                }
                imageUrl = attachment.url;
            } else {
                imageUrl = args[0];
            }

            await loadingMsg.edit('â³ Upscaling ke 2x resolution dengan AI...');

            const result = await upscaleImage(imageUrl);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Gagal upscale gambar: ${result.error}`);
            }

            const hdAttachment = new AttachmentBuilder(result.buffer, { name: 'hd_image.png' });

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('âœ¨ Image Enhanced to HD!')
                .setDescription('Gambar kamu sudah di-upscale dengan kualitas iPhone Pro Max!')
                .addFields(
                    { name: 'ðŸ“Š Original', value: 'Standard Quality', inline: true },
                    { name: 'ðŸŽ¨ Enhanced', value: `${result.width}x${result.height}px`, inline: true },
                    { name: 'ðŸ“ˆ Upscale', value: '2x Resolution', inline: true }
                )
                .setImage('attachment://hd_image.png')
                .setFooter({ text: 'âœ¨ Enhanced with AI | iPhone Quality' })
                .setTimestamp();

            await loadingMsg.edit({ content: null, embeds: [embed], files: [hdAttachment] });

        } catch (error) {
            console.error('HD Image error:', error);
            await loadingMsg.edit('âŒ Gagal memproses gambar ke HD.');
        }
    }

    // ===== COMMAND: HD VIDEO =====
    if (command === 'hdvideo' || command === 'hdv') {
        if (args.length === 0) {
            return message.reply('âŒ Sertakan URL video! Contoh: `!hdvideo https://tiktok.com/...`');
        }

        const url = args[0];
        const loadingMsg = await message.reply('â³ Downloading dan processing video ke HD...');

        try {
            // Download video dulu
            let videoUrl;
            
            if (url.includes('tiktok.com')) {
                const result = await downloadMediaTikTok(url);
                if (!result.success) {
                    return loadingMsg.edit('âŒ Gagal download video TikTok.');
                }
                videoUrl = result.hdVideoUrl || result.videoUrl;
            } else if (url.includes('instagram.com')) {
                const result = await downloadMediaInstagram(url);
                if (!result.success) {
                    return loadingMsg.edit('âŒ Gagal download video Instagram.');
                }
                videoUrl = result.data;
            } else {
                videoUrl = url;
            }

            await loadingMsg.edit('â³ Upscaling video ke HD (ini mungkin butuh waktu)...');

            const result = await upscaleVideo(videoUrl);

            if (!result.success) {
                return loadingMsg.edit(`âŒ Gagal upscale video: ${result.error}`);
            }

            // Check file size (Discord limit: 25MB normal, 50MB Nitro)
            const fileSizeMB = result.size / (1024 * 1024);
            
            if (fileSizeMB > 25) {
                // File terlalu besar, kirim link download
                const embed = new EmbedBuilder()
                    .setColor('#ffaa00')
                    .setTitle('âš ï¸ Video Terlalu Besar')
                    .setDescription('Video HD sudah siap, tapi ukurannya melebihi limit Discord (25MB)')
                    .addFields(
                        { name: 'ðŸ“Š Size', value: `${fileSizeMB.toFixed(2)} MB`, inline: true },
                        { name: 'ðŸŽ¨ Quality', value: 'iPhone Pro Max HD', inline: true }
                    )
                    .setFooter({ text: 'Upload ke cloud storage untuk share' });

                await loadingMsg.edit({ embeds: [embed] });
                
                // Cleanup
                fs.unlinkSync(result.path);
                
            } else {
                // Upload video HD
                const hdAttachment = new AttachmentBuilder(result.path, { name: 'hd_video.mp4' });

                const embed = new EmbedBuilder()
                    .setColor('#00ff00')
                    .setTitle('âœ¨ Video Enhanced to HD!')
                    .setDescription('Video kamu sudah di-upscale dengan kualitas iPhone Pro Max!')
                    .addFields(
                        { name: 'ðŸ“Š Size', value: `${fileSizeMB.toFixed(2)} MB`, inline: true },
                        { name: 'ðŸŽ¨ Quality', value: '2x Resolution HD', inline: true },
                        { name: 'ðŸ“ˆ Enhancement', value: 'Color + Sharpness', inline: true }
                    )
                    .setFooter({ text: 'âœ¨ Enhanced with FFmpeg | iPhone Quality' })
                    .setTimestamp();

                await loadingMsg.edit({ content: null, embeds: [embed], files: [hdAttachment] });

                // Cleanup
                setTimeout(() => {
                    if (fs.existsSync(result.path)) {
                        fs.unlinkSync(result.path);
                    }
                }, 5000);
            }

        } catch (error) {
            console.error('HD Video error:', error);
            await loadingMsg.edit('âŒ Gagal memproses video ke HD.');
        }
    }

    // ===== COMMAND: ENHANCE =====
    if (command === 'enhance') {
        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('âœ¨ HD Enhancement Commands')
            .setDescription('Tingkatkan kualitas media kamu seperti iPhone Pro Max!')
            .addFields(
                { 
                    name: 'ðŸ–¼ï¸ HD Image', 
                    value: '`!hdimage <url>` atau upload gambar + `!hdimage`\nâ€¢ Upscale 2x resolution\nâ€¢ AI sharpening\nâ€¢ Color enhancement\nâ€¢ Noise reduction' 
                },
                { 
                    name: 'ðŸŽ¥ HD Video', 
                    value: '`!hdvideo <url>`\nâ€¢ Upscale 2x resolution\nâ€¢ iPhone-style color grading\nâ€¢ Enhanced sharpness\nâ€¢ High bitrate export' 
                },
                { 
                    name: 'ðŸ“¥ Smart Download', 
                    value: '`!dl <url> hd` - Download dengan HD enhancement otomatis' 
                }
            )
            .addFields(
                { 
                    name: 'ðŸŽ¨ Enhancement Features', 
                    value: 'âœ… 2x Resolution Upscaling\nâœ… AI-Powered Sharpening\nâœ… Color Saturation +15%\nâœ… Contrast Enhancement +5%\nâœ… iPhone Pro Max Quality\nâœ… H.264 High Profile\nâœ… AAC Audio 256kbps' 
                }
            )
            .setFooter({ text: 'Processing time: 10-60 seconds tergantung ukuran file' });

        return message.reply({ embeds: [embed] });
    }

    // ===== COMMAND: DEPLOY =====
    if (command === 'deploy') {
        if (args.length === 0) {
            return message.reply('âŒ Sertakan nama project! Contoh: `!deploy mywebsite html`');
        }

        const projectName = args[0].toLowerCase().replace(/[^a-z0-9-]/g, '-');
        const template = args[1] || 'html';

        if (!['html', 'nextjs'].includes(template)) {
            return message.reply('âŒ Template tidak valid! Gunakan: `html` atau `nextjs`');
        }

        const loadingMsg = await message.reply('â³ Membuat dan deploy project ke Vercel...');

        try {
            const createResult = await createVercelProject(projectName, template);
            if (!createResult.success) {
                return loadingMsg.edit(`âŒ Gagal membuat project: ${createResult.error}`);
            }

            await loadingMsg.edit('â³ Project dibuat! Sedang deploy ke Vercel...');

            const deployResult = await deployToVercelAPI(createResult.projectPath, projectName);
            
            if (!deployResult.success) {
                return loadingMsg.edit(`âŒ Gagal deploy: ${deployResult.error}`);
            }

            const successEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('ðŸŽ‰ Website berhasil di-deploy!')
                .addFields(
                    { name: 'ðŸ“¦ Project', value: projectName, inline: true },
                    { name: 'ðŸ“„ Template', value: template, inline: true },
                    { name: 'ðŸŒ URL', value: deployResult.url }
                )
                .setTimestamp();

            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setLabel('Buka Website')
                        .setURL(deployResult.url)
                        .setStyle(ButtonStyle.Link)
                );

            await loadingMsg.edit({ content: null, embeds: [successEmbed], components: [row] });
        } catch (error) {
            console.error('Deploy command error:', error);
            await loadingMsg.edit(`âŒ Terjadi kesalahan: ${error.message}`);
        }
    }

    // ===== COMMAND: DEPLOY LIST =====
    if (command === 'deploylist') {
        try {
            const projects = fs.readdirSync(CONFIG.PROJECTS_DIR);
            
            if (projects.length === 0) {
                return message.reply('ðŸ“¦ Belum ada project yang di-deploy.');
            }

            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle('ðŸ“¦ Daftar Project')
                .setDescription(projects.map((p, i) => `${i + 1}. ${p}`).join('\n'))
                .setFooter({ text: `Total: ${projects.length} project` });

            message.reply({ embeds: [embed] });
        } catch (error) {
            message.reply('âŒ Gagal membaca daftar project.');
        }
    }
});

// Login
client.login(CONFIG.TOKEN).catch(err => {
    console.error('âŒ Gagal login! Periksa token bot.');
    console.error(err);
});

process.on('unhandledRejection', error => {
    console.error('Unhandled rejection:', error);
});