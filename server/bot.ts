import { Client, GatewayIntentBits, Partials, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, TextChannel } from "discord.js";
import { storage } from "./storage";

// Global client instance
let client: Client | null = null;

export function setupBot() {
  if (client) return client;

  // We need to request the token or check env
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    console.log("No DISCORD_TOKEN found, bot will not start until token is provided.");
    return null;
  }

  client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
    ],
    partials: [Partials.Channel, Partials.Message, Partials.Reaction],
  });

  client.once("ready", () => {
    console.log(`Logged in as ${client?.user?.tag}!`);
  });

  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isButton()) return;

    try {
      if (interaction.customId === "create_ticket") {
        await handleCreateTicket(interaction);
      } else if (interaction.customId === "close_ticket") {
        await handleCloseTicket(interaction);
      } else if (interaction.customId === "claim_ticket") {
        await handleClaimTicket(interaction);
      }
    } catch (error) {
      console.error("Interaction error:", error);
      try {
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: 'An error occurred while processing your request.', ephemeral: true });
        }
      } catch (e) { /* ignore */ }
    }
  });

  client.on("messageCreate", async (message) => {
    if (message.author.bot) return;

    const config = await storage.getBotConfig();
    const prefix = config.prefix || ",";

    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift()?.toLowerCase();

    if (command === "claim") {
       // Check permissions
       if (!await checkStaffRole(message.member)) return;
       // We need to map message to interaction-like handling or just reuse logic
       // For simplicity, let's implement basic logic here or reuse
       const ticket = await storage.getTicketByChannelId(message.channelId);
       if (!ticket || ticket.status === 'closed') return message.reply("This is not an open ticket channel.");
       
       if (ticket.status === 'claimed') return message.reply(`Already claimed by <@${ticket.claimedById}>`);

       await storage.updateTicket(ticket.id, { 
           status: 'claimed', 
           claimedById: message.author.id 
       });

       // Update stats
       await storage.updateUserStats(message.author.id, {
           username: message.author.username,
           ticketsHandled: (await storage.getUserStats(message.author.id))?.ticketsHandled || 0 + 1
       });

       // Send claimed embed
       const embed = new EmbedBuilder()
         .setTitle("Ticket Claimed")
         .setDescription(`This ticket has been claimed by ${message.author}.`)
         .setColor("Green");
        
       await message.channel.send({ embeds: [embed] });

    } else if (command === "close") {
       if (!await checkStaffRole(message.member)) return;
       // Trigger close logic
       // Ideally reuse the handleCloseTicket logic but adapted for message
       const ticket = await storage.getTicketByChannelId(message.channelId);
       if (!ticket || ticket.status === 'closed') return;

       await storage.updateTicket(ticket.id, { 
           status: 'closed', 
           closedAt: new Date() 
       });
       
       // Add point to creator and claimer if applicable
       // ... logic for points ...

       await message.channel.send("Ticket closing in 5 seconds...");
       setTimeout(() => {
           if (message.channel.type === ChannelType.GuildText) {
             message.channel.delete().catch(() => {});
           }
       }, 5000);
    }
  });

  client.login(token).catch(err => console.error("Login failed:", err));
  return client;
}

// Helpers
async function checkStaffRole(member: any) {
    if (!member) return false;
    const config = await storage.getBotConfig();
    const staffRoles = [...(config.chefRoleIds || []), ...(config.helperRoleIds || []), ...(config.adminRoleIds || [])];
    return member.roles.cache.some((r: any) => staffRoles.includes(r.id));
}

async function handleCreateTicket(interaction: any) {
  await interaction.deferReply({ ephemeral: true });

  const config = await storage.getBotConfig();
  const insideSettings = await storage.getPanelSettings('inside');
  
  // Check for existing open ticket?
  const existing = await storage.getUserOpenTicket(interaction.user.id);
  if (existing) return interaction.editReply(`You already have an open ticket: <#${existing.channelId}>`);

  if (!interaction.guild) return;

  // Create Channel
  const categoryId = config.ticketCategoryId;
  
  const channel = await interaction.guild.channels.create({
    name: `ticket-${interaction.user.username}`,
    type: ChannelType.GuildText,
    parent: categoryId || undefined,
    permissionOverwrites: [
      {
        id: interaction.guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: interaction.user.id,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
      },
      // Add staff roles
      ...(config.chefRoleIds || []).map((id: string) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })),
      ...(config.helperRoleIds || []).map((id: string) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })),
      ...(config.adminRoleIds || []).map((id: string) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })),
    ],
  });

  // Save to DB
  const ticket = await storage.createTicket({
      channelId: channel.id,
      creatorId: interaction.user.id,
      status: 'open'
  });

  // Update Stats (Ticket Created)
  const stats = await storage.getUserStats(interaction.user.id);
  await storage.updateUserStats(interaction.user.id, {
      ticketsCreated: (stats?.ticketsCreated || 0) + 1,
      username: interaction.user.username
  });

  // Send Inside Embed
  const embed = new EmbedBuilder()
    .setTitle(insideSettings?.title || "Welcome")
    .setDescription((insideSettings?.description || "Support will be with you shortly.")
        .replace('{user}', interaction.user.toString())
        .replace('{id}', ticket.id.toString()))
    .setColor((insideSettings?.color as any) || "Blue");
    
  if (insideSettings?.imageUrl) embed.setImage(insideSettings.imageUrl);
  if (insideSettings?.thumbnailUrl) embed.setThumbnail(insideSettings.thumbnailUrl);
  if (insideSettings?.footerText) embed.setFooter({ text: insideSettings.footerText, iconURL: insideSettings.footerIconUrl || undefined });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('claim_ticket').setLabel('Claim').setStyle(ButtonStyle.Success).setEmoji('✋'),
      new ButtonBuilder().setCustomId('close_ticket').setLabel('Close').setStyle(ButtonStyle.Danger).setEmoji('🔒')
  );

  // Mentions
  let content = `${interaction.user}`;
  const mentionRoles = insideSettings?.mentionRoleIds || [];
  if (mentionRoles.length > 0) {
      content += " " + mentionRoles.map((id: string) => `<@&${id}>`).join(" ");
  }

  await channel.send({ content, embeds: [embed], components: [row] });

  await interaction.editReply(`Ticket created: ${channel}`);
}

async function handleClaimTicket(interaction: any) {
    if (!await checkStaffRole(interaction.member)) return interaction.reply({ content: "Missing permissions.", ephemeral: true });

    const ticket = await storage.getTicketByChannelId(interaction.channelId);
    if (!ticket) return interaction.reply({ content: "Ticket not found in DB.", ephemeral: true });
    if (ticket.status !== 'open') return interaction.reply({ content: "Ticket already claimed or closed.", ephemeral: true });

    await storage.updateTicket(ticket.id, { status: 'claimed', claimedById: interaction.user.id });

    // Update stats
    const stats = await storage.getUserStats(interaction.user.id);
    await storage.updateUserStats(interaction.user.id, {
        ticketsHandled: (stats?.ticketsHandled || 0) + 1,
        username: interaction.user.username
    });

    const embed = new EmbedBuilder()
         .setTitle("Ticket Claimed")
         .setDescription(`Claimed by ${interaction.user}`)
         .setColor("Green");
    
    await interaction.reply({ embeds: [embed] });
}

async function handleCloseTicket(interaction: any) {
    if (!await checkStaffRole(interaction.member)) return interaction.reply({ content: "Missing permissions.", ephemeral: true });

    const ticket = await storage.getTicketByChannelId(interaction.channelId);
    if (!ticket) return interaction.reply({ content: "Ticket not found.", ephemeral: true });

    await storage.updateTicket(ticket.id, { status: 'closed', closedAt: new Date() });

    // Points Logic
    // 1. Creator gets 1 point
    const creatorStats = await storage.getUserStats(ticket.creatorId);
    await storage.updateUserStats(ticket.creatorId, { points: (creatorStats?.points || 0) + 1 });
    
    // 2. Claimer gets 1 point (if claimed)
    if (ticket.claimedById) {
        const claimerStats = await storage.getUserStats(ticket.claimedById);
        await storage.updateUserStats(ticket.claimedById, { points: (claimerStats?.points || 0) + 1 });
    }

    // Role Rewards Check
    await checkAndAwardRoles(interaction.guild, ticket.creatorId);
    if (ticket.claimedById) await checkAndAwardRoles(interaction.guild, ticket.claimedById);


    await interaction.reply("Ticket Closed. Deleting in 5 seconds...");
    
    // Log Transcript (Placeholder)
    // const config = await storage.getBotConfig();
    // if (config.transcriptsEnabled && config.transcriptChannelId) { ... }

    setTimeout(() => {
        interaction.channel?.delete().catch(() => {});
    }, 5000);
}

async function checkAndAwardRoles(guild: any, userId: string) {
    const stats = await storage.getUserStats(userId);
    if (!stats) return;
    const rewards = await storage.getRoleRewards();
    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member) return;

    for (const reward of rewards) {
        if (stats.points >= reward.pointsRequired) {
             if (!member.roles.cache.has(reward.roleId)) {
                 await member.roles.add(reward.roleId).catch(() => console.log(`Failed to add role ${reward.roleId} to ${userId}`));
             }
        }
    }
}

export async function deployMainPanel() {
    if (!client || !client.isReady()) throw new Error("Bot not ready");
    
    const settings = await storage.getPanelSettings('main');
    if (!settings || !settings.channelId) throw new Error("Main panel not configured or channel ID missing");

    const channel = await client.channels.fetch(settings.channelId) as TextChannel;
    if (!channel) throw new Error("Channel not found");

    const embed = new EmbedBuilder()
        .setTitle(settings.title || "Open a Ticket")
        .setDescription(settings.description || "Click the button below to open a ticket.")
        .setColor((settings.color as any) || "Blurple");

    if (settings.imageUrl) embed.setImage(settings.imageUrl);
    if (settings.thumbnailUrl) embed.setThumbnail(settings.thumbnailUrl);
    if (settings.footerText) embed.setFooter({ text: settings.footerText, iconURL: settings.footerIconUrl || undefined });

    // Button Style Mapping
    let style = ButtonStyle.Primary;
    if (settings.buttonStyle === 'Secondary') style = ButtonStyle.Secondary;
    else if (settings.buttonStyle === 'Success') style = ButtonStyle.Success;
    else if (settings.buttonStyle === 'Danger') style = ButtonStyle.Danger;

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId('create_ticket')
            .setLabel(settings.buttonLabel || "Create Ticket")
            .setEmoji(settings.buttonEmoji || "📩")
            .setStyle(style)
    );

    await channel.send({ embeds: [embed], components: [row] });
    return true;
}
