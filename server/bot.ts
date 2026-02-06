import { Client, GatewayIntentBits, Partials, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, TextChannel, REST, Routes, SlashCommandBuilder } from "discord.js";
import { storage } from "./storage";

// Global client instance
let client: Client | null = null;

export async function setupBot() {
  if (client) return client;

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

  client.once("ready", async () => {
    console.log(`Logged in as ${client?.user?.tag}!`);
    if (client?.user) {
      await registerSlashCommands(client.user.id, token);
    }
  });

  client.on("interactionCreate", async (interaction) => {
    if (interaction.isButton()) {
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
      }
    } else if (interaction.isChatInputCommand()) {
      const { commandName } = interaction;
      if (commandName === 'leaderboard') {
        const stats = await storage.getAllUserStats();
        const embed = new EmbedBuilder()
          .setTitle("Leaderboard")
          .setColor("Blurple")
          .setDescription(stats.map((s, i) => `${i + 1}. <@${s.userId}> - ${s.points} points`).join("\n") || "No data yet.");
        await interaction.reply({ embeds: [embed] });
      } else if (commandName === 'adjust-points') {
        if (!await checkStaffRole(interaction.member)) return interaction.reply({ content: "Missing permissions.", ephemeral: true });
        const user = interaction.options.getUser('user');
        const points = interaction.options.getInteger('points');
        const action = interaction.options.getString('action');
        
        if (!user || points === null || !action) return;

        const current = await storage.getUserStats(user.id);
        const currentPoints = current?.points || 0;
        let newPoints = currentPoints;

        if (action === 'add') newPoints += points;
        else if (action === 'remove') newPoints = Math.max(0, currentPoints - points);
        else if (action === 'set') newPoints = points;

        await storage.updateUserStats(user.id, { points: newPoints, username: user.username });
        await interaction.reply({ content: `Updated points for ${user}: ${newPoints}`, ephemeral: true });
      } else if (commandName === 'deploy') {
        if (!await checkStaffRole(interaction.member)) return interaction.reply({ content: "Missing permissions.", ephemeral: true });
        try {
          await deployMainPanel();
          await interaction.reply({ content: "Main panel deployed!", ephemeral: true });
        } catch (e: any) {
          await interaction.reply({ content: `Failed: ${e.message}`, ephemeral: true });
        }
      }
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
       if (!await checkStaffRole(message.member)) return;
       const ticket = await storage.getTicketByChannelId(message.channelId);
       if (!ticket || ticket.status === 'closed') return message.reply("This is not an open ticket channel.");
       if (ticket.status === 'claimed') return message.reply(`Already claimed by <@${ticket.claimedById}>`);

       await storage.updateTicket(ticket.id, { 
           status: 'claimed', 
           claimedById: message.author.id 
       });

       const stats = await storage.getUserStats(message.author.id);
       await storage.updateUserStats(message.author.id, {
           username: message.author.username,
           ticketsHandled: (stats?.ticketsHandled || 0) + 1
       });

       const embed = new EmbedBuilder()
         .setTitle("Ticket Claimed")
         .setDescription(`This ticket has been claimed by ${message.author}.`)
         .setColor("Green");
        
       await message.channel.send({ embeds: [embed] });

    } else if (command === "close") {
       if (!await checkStaffRole(message.member)) return;
       const ticket = await storage.getTicketByChannelId(message.channelId);
       if (!ticket || ticket.status === 'closed') return;

       await storage.updateTicket(ticket.id, { 
           status: 'closed', 
           closedAt: new Date() 
       });
       
       const creatorStats = await storage.getUserStats(ticket.creatorId);
       await storage.updateUserStats(ticket.creatorId, { points: (creatorStats?.points || 0) + 1 });
       
       if (ticket.claimedById) {
           const claimerStats = await storage.getUserStats(ticket.claimedById);
           await storage.updateUserStats(ticket.claimedById, { points: (claimerStats?.points || 0) + 1 });
       }

       await message.channel.send("Ticket closed. Deleting in 5 seconds...");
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

async function registerSlashCommands(clientId: string, token: string) {
  const commands = [
    new SlashCommandBuilder().setName('leaderboard').setDescription('Show top points'),
    new SlashCommandBuilder().setName('deploy').setDescription('Deploy the main ticket panel'),
    new SlashCommandBuilder().setName('adjust-points').setDescription('Adjust user points')
      .addUserOption(opt => opt.setName('user').setDescription('Target user').setRequired(true))
      .addStringOption(opt => opt.setName('action').setDescription('Action to perform').setRequired(true).addChoices(
        { name: 'Add', value: 'add' },
        { name: 'Remove', value: 'remove' },
        { name: 'Set', value: 'set' }
      ))
      .addIntegerOption(opt => opt.setName('points').setDescription('Points amount').setRequired(true)),
  ].map(command => command.toJSON());

  const rest = new REST({ version: '10' }).setToken(token);
  try {
    console.log('Started refreshing application (/) commands.');
    await rest.put(Routes.applicationCommands(clientId), { body: commands });
    console.log('Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error(error);
  }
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
  
  const existing = await storage.getUserOpenTicket(interaction.user.id);
  if (existing) return interaction.editReply(`You already have an open ticket: <#${existing.channelId}>`);

  if (!interaction.guild) return;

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
      ...(config.chefRoleIds || []).map((id: string) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })),
      ...(config.helperRoleIds || []).map((id: string) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })),
      ...(config.adminRoleIds || []).map((id: string) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })),
    ],
  });

  const ticket = await storage.createTicket({
      channelId: channel.id,
      creatorId: interaction.user.id,
      status: 'open'
  });

  const stats = await storage.getUserStats(interaction.user.id);
  await storage.updateUserStats(interaction.user.id, {
      ticketsCreated: (stats?.ticketsCreated || 0) + 1,
      username: interaction.user.username
  });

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

    const creatorStats = await storage.getUserStats(ticket.creatorId);
    await storage.updateUserStats(ticket.creatorId, { points: (creatorStats?.points || 0) + 1 });
    
    if (ticket.claimedById) {
        const claimerStats = await storage.getUserStats(ticket.claimedById);
        await storage.updateUserStats(ticket.claimedById, { points: (claimerStats?.points || 0) + 1 });
    }

    await checkAndAwardRoles(interaction.guild, ticket.creatorId);
    if (ticket.claimedById) await checkAndAwardRoles(interaction.guild, ticket.claimedById);

    await interaction.reply("Ticket Closed. Deleting in 5 seconds...");
    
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
        if ((stats.points ?? 0) >= reward.pointsRequired) {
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
