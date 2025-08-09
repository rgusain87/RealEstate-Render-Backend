import prisma from "../library/prisma.js";
import { ObjectId } from "mongodb"; // Needed for ID conversion

export const getChats = async (req, res) => {
  const tokenUserId = req.userId;

  try {
    const chats = await prisma.chat.findMany({
      where: {
        userIDs: {
          has: tokenUserId,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const enrichedChats = await Promise.all(chats.map(async (chat) => {
      const receiverId = chat.userIDs.find((id) => id !== tokenUserId);
   
   
    if (!receiverId) return null;

        try {
          const receiver = await prisma.user.findUnique({
            where: { id: receiverId },
            select: { id: true, username: true, avatar: true },
          });

          // If receiver not found, skip the chat
          if (!receiver) return null;

          return {
            ...chat,
            receiver,
          };
        } catch (error) {
          console.error("Failed to fetch receiver:", error);
          return null;
        }
      })
    );

    const filteredChats = enrichedChats.filter((chat) => chat !== null);

    res.status(200).json(filteredChats);
  } catch (err) {
    console.error("getChats error:", err);
    res.status(500).json({ message: "Failed to get chats!" });
  }
};
export const getChat = async (req, res) => {
  const tokenUserId = req.userId;
  const chatId = req.params.id;

  try {
    const chat = await prisma.chat.findFirst({
      where: {
        id: chatId,
        userIDs: {
          has: tokenUserId,
        },
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!chat) {
      return res.status(404).json({ message: "Chat not found!" });
    }

    await prisma.chat.update({
      where: { id: chatId },
      data: {
        seenBy: {
          push: tokenUserId,
        },
      },
    });

    res.status(200).json(chat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to get chat!" });
  }
};

export const addChat = async (req, res) => {
  const tokenUserId = req.userId;
  const receiverId = req.body.receiverId;

  try {
    // Check if chat already exists
    const existingChat = await prisma.chat.findFirst({
      where: {
        userIDs: {
          hasEvery: [tokenUserId, receiverId],
        },
      },
    });

    if (existingChat) {
      return res.status(200).json(existingChat);
    }

    const newChat = await prisma.chat.create({
      data: {
        userIDs: [tokenUserId, receiverId],
        seenBy: [],
      },
    });

    res.status(201).json(newChat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add chat!" });
  }
};

export const readChat = async (req, res) => {
  const tokenUserId = req.userId;
  const chatId = req.params.id;

  try {
    const updatedChat = await prisma.chat.update({
      where: { id: chatId },
      data: {
        seenBy: {
          set: [tokenUserId],
        },
      },
    });

    res.status(200).json(updatedChat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to mark chat as read!" });
  }
};
