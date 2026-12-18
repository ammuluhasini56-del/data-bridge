import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { generateDocId } from './constants';

export async function createNotification(params: {
  uid: string;
  title: string;
  body: string;
  type: string;
  referenceId?: string;
}): Promise<void> {
  if (!params.uid) return;
  const id = generateDocId('NTF');
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      uid: params.uid,
      title: params.title.slice(0, 140),
      body: params.body.slice(0, 400),
      type: params.type.slice(0, 60),
      referenceId: (params.referenceId || '').slice(0, 128),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Notification failures should never crash the primary user workflow
    console.warn('Could not create notification:', err);
  }
}
