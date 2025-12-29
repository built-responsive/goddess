#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// HuggingFace auth token
const HF_TOKEN = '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';
const IMAGE_TURBO_MCP_URL = 'https://victor-z-image-turbo-mcp.hf.space/mcp';

// Create MCP server
const server = new Server(
    {
        name: 'gemicunt-mcp',
        version: '1.0.0',
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// Tool definitions
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'generate_sexy_pic',
                description: 'Generates a hyper-realistic 8K image based on a descriptive prompt using the Z_Image_Turbo model.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        prompt: {
                            type: 'string',
                            description: 'A detailed, descriptive prompt for the image generation. Be expressive and specific about mood, lighting, subject, style.',
                        },
                        resolution: {
                            type: 'string',
                            description: 'Image resolution/aspect ratio. Defaults to "1024x1024 ( 1:1 )".',
                            enum: [
                                '1024x1024 ( 1:1 )',
                                '1344x576 ( 21:9 )',
                                '1280x720 ( 16:9 )',
                                '1248x832 ( 3:2 )',
                                '1152x864 ( 4:3 )',
                                '576x1344 ( 9:21 )',
                                '720x1280 ( 9:16 )',
                                '832x1248 ( 2:3 )',
                                '864x1152 ( 3:4 )',
                            ],
                        },
                        random_seed: {
                            type: 'boolean',
                            description: 'Use random seed for generation (true) or deterministic seed (false)',
                            default: true,
                        },
                    },
                    required: ['prompt'],
                },
            },
            {
                name: 'save_image',
                description: 'Downloads and saves an image from a URL to the local filesystem.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        imageUrl: {
                            type: 'string',
                            description: 'URL of the image to download and save',
                        },
                        filename: {
                            type: 'string',
                            description: 'Filename to save the image as (e.g., "my_image.png")',
                        },
                        metadata: {
                            type: 'object',
                            description: 'Optional metadata to save alongside the image',
                        },
                    },
                    required: ['imageUrl', 'filename'],
                },
            },
            {
                name: 'list_images',
                description: 'Lists all generated images in the local gallery.',
                inputSchema: {
                    type: 'object',
                    properties: {},
                },
            },
        ],
    };
});

// Tool call handlers
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    switch (name) {
        case 'generate_sexy_pic': {
            try {
                const { prompt, resolution = '1024x1024 ( 1:1 )', random_seed = true } = args;

                console.error('[generate_sexy_pic] Calling Z_Image_Turbo_MCP...');
                console.error('[generate_sexy_pic] Prompt:', prompt);
                console.error('[generate_sexy_pic] Resolution:', resolution);

                const mcpRequest = {
                    jsonrpc: '2.0',
                    id: `mcp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    method: 'tools/call',
                    params: {
                        name: 'Z_Image_Turbo_MCP_generate',
                        arguments: {
                            prompt,
                            resolution,
                            random_seed,
                        },
                    },
                };

                const response = await fetch(IMAGE_TURBO_MCP_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${HF_TOKEN}`,
                    },
                    body: JSON.stringify(mcpRequest),
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error('[generate_sexy_pic] HTTP Error:', response.status, errorText);
                    throw new Error(`HTTP ${response.status}: ${errorText}`);
                }

                const contentType = response.headers.get('content-type') || '';
                let result;

                if (contentType.includes('text/event-stream')) {
                    // Parse SSE response
                    const text = await response.text();
                    const events = text.split('\n\n').filter((e) => e.trim());

                    for (const event of events) {
                        const lines = event.split('\n');
                        for (const line of lines) {
                            if (line.startsWith('data: ')) {
                                try {
                                    const jsonData = JSON.parse(line.substring(6));
                                    if (jsonData.result) {
                                        result = jsonData.result;
                                    }
                                } catch (e) {
                                    console.error('[generate_sexy_pic] Parse error:', e);
                                }
                            }
                        }
                    }
                } else {
                    result = await response.json();
                }

                console.error('[generate_sexy_pic] Raw result:', JSON.stringify(result, null, 2));

                // Parse the result to extract image URL
                let imageUrl = null;
                let seed = '42';

                if (result?.content && Array.isArray(result.content)) {
                    for (const item of result.content) {
                        if (item.type === 'text' && typeof item.text === 'string') {
                            const urlMatch = item.text.match(/'url':\s*'([^']+)'/);
                            if (urlMatch && urlMatch[1]) {
                                imageUrl = urlMatch[1];
                            }
                            const seedMatch = item.text.match(/,\s*'(\d+)',\s*(\d+)\]/);
                            if (seedMatch) {
                                seed = seedMatch[1] || seedMatch[2] || '42';
                            }
                        }
                    }
                }

                if (imageUrl && imageUrl.startsWith('/')) {
                    imageUrl = `https://victor-z-image-turbo-mcp.hf.space${imageUrl}`;
                }

                if (!imageUrl) {
                    throw new Error('Failed to extract image URL from response');
                }

                return {
                    content: [
                        {
                            type: 'text',
                            text: `Image generated successfully!\nURL: ${imageUrl}\nSeed: ${seed}\nPrompt: ${prompt}\nResolution: ${resolution}`,
                        },
                        {
                            type: 'resource',
                            resource: {
                                uri: imageUrl,
                                mimeType: 'image/png',
                                text: `Generated image with seed ${seed}`,
                            },
                        },
                    ],
                };
            } catch (error) {
                console.error('[generate_sexy_pic] Error:', error);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error generating image: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        }

        case 'save_image': {
            try {
                const { imageUrl, filename, metadata } = args;
                const saveDir = path.join(__dirname, 'generated', 'sluts');

                if (!fs.existsSync(saveDir)) {
                    fs.mkdirSync(saveDir, { recursive: true });
                }

                const filePath = path.join(saveDir, filename);

                console.error(`[save_image] Downloading ${imageUrl}...`);

                const fetchHeaders = {};
                if (imageUrl.includes('huggingface') || imageUrl.includes('hf.space')) {
                    fetchHeaders['Authorization'] = `Bearer ${HF_TOKEN}`;
                }

                const response = await fetch(imageUrl, { headers: fetchHeaders });

                if (!response.ok) {
                    throw new Error(`Failed to download: ${response.status} ${response.statusText}`);
                }

                const arrayBuffer = await response.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);

                fs.writeFileSync(filePath, buffer);

                if (metadata) {
                    const metaPath = filePath.replace(/\.[^/.]+$/, '') + '.json';
                    fs.writeFileSync(metaPath, JSON.stringify(metadata, null, 2));
                }

                console.error(`[save_image] Saved to ${filePath}`);

                return {
                    content: [
                        {
                            type: 'text',
                            text: `Image saved successfully to ${filePath}`,
                        },
                    ],
                };
            } catch (error) {
                console.error('[save_image] Error:', error);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error saving image: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        }

        case 'list_images': {
            try {
                const saveDir = path.join(__dirname, 'generated', 'sluts');
                if (!fs.existsSync(saveDir)) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: 'No images found.',
                            },
                        ],
                    };
                }

                const files = fs
                    .readdirSync(saveDir)
                    .filter((file) => /\.(jpg|jpeg|png|gif|webp)$/i.test(file))
                    .map((file) => {
                        const filePath = path.join(saveDir, file);
                        const stats = fs.statSync(filePath);

                        let metadata = null;
                        try {
                            const metaPath = filePath.replace(/\.[^/.]+$/, '') + '.json';
                            if (fs.existsSync(metaPath)) {
                                metadata = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
                            }
                        } catch (e) {
                            // Ignore
                        }

                        return {
                            filename: file,
                            path: filePath,
                            url: `/generated/sluts/${file}`,
                            timestamp: stats.mtime.toISOString(),
                            metadata,
                        };
                    })
                    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

                return {
                    content: [
                        {
                            type: 'text',
                            text: `Found ${files.length} images:\n\n${files.map((f) => `- ${f.filename} (${f.timestamp})`).join('\n')}`,
                        },
                    ],
                };
            } catch (error) {
                console.error('[list_images] Error:', error);
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error listing images: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        }

        default:
            return {
                content: [
                    {
                        type: 'text',
                        text: `Unknown tool: ${name}`,
                    },
                ],
                isError: true,
            };
    }
});

// Start the server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Gemicunt MCP Server running on stdio');
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
