import prisma from "./prisma";

export interface CreateNotificationParams {
  userId: string;
  title: string;
  message: string;
  link?: string | null;
  type: string;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
}

export async function createNotification({
  userId,
  title,
  message,
  link,
  type,
  relatedEntityType,
  relatedEntityId,
}: CreateNotificationParams) {
  try {
    if (!prisma.notification) {
      throw new Error("Prisma delegate 'notification' is undefined. Ensure prisma generate has been executed.");
    }
    return await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        link: link ?? null,
        type,
        relatedEntityType: relatedEntityType ?? null,
        relatedEntityId: relatedEntityId ?? null,
        isRead: false,
      },
    });
  } catch (error) {
    console.error("Failed to persist notification:", error);
    return null;
  }
}

export async function getUserNotifications(userId: string) {
  if (!prisma.notification) {
    throw new Error("Prisma delegate 'notification' is undefined. Ensure prisma generate has been executed.");
  }
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 25,
  });
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  if (!prisma.notification) {
    return 0;
  }
  return prisma.notification.count({
    where: { userId, isRead: false },
  });
}

export async function markNotificationAsRead(id: string, userId: string) {
  if (!prisma.notification) {
    throw new Error("Prisma delegate 'notification' is undefined.");
  }
  return prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function markAllNotificationsAsRead(userId: string) {
  if (!prisma.notification) {
    throw new Error("Prisma delegate 'notification' is undefined.");
  }
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
}
