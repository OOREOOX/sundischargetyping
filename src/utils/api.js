import { auth, db, storage } from './firebase';
import { 
  signInWithEmailAndPassword
} from 'firebase/auth';
import { 
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc, query, where, orderBy
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';

export const api = {
  // Auth
  login: async (username, password) => {
    let email = username;
    if (!email.includes('@')) {
      email = username + '@sunhospital.com';
    }
    const userCred = await signInWithEmailAndPassword(auth, email, password);
    const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
    
    let userData = { 
      id: userCred.user.uid, 
      role: 'staff', 
      full_name: username 
    };
    
    if (userDoc.exists()) {
      userData = { id: userDoc.id, ...userDoc.data() };
    }
    
    return { user: userData, token: await userCred.user.getIdToken() };
  },
  
  register: async (userData) => {
    throw new Error('Please create users directly in the Firebase Console (Authentication tab) for security reasons.');
  },
  
  getUsers: async () => {
    const q = query(collection(db, 'users'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },
  
  deleteUser: async (id) => {
    await deleteDoc(doc(db, 'users', id));
  },
  
  getDoctors: async () => {
    const q = query(collection(db, 'users'), where('role', '==', 'doctor'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  // Discharges
  getDischarges: async (search = '', status = '') => {
    let q = collection(db, 'discharges');
    if (status) {
      q = query(q, where('status', '==', status));
    }
    const snapshot = await getDocs(q);
    let results = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    if (search) {
      const ls = search.toLowerCase();
      results = results.filter(r => 
        (r.patient_name && r.patient_name.toLowerCase().includes(ls)) ||
        (r.patient_code && r.patient_code.toLowerCase().includes(ls))
      );
    }
    return results.sort((a,b) => (b.updated_at || 0) - (a.updated_at || 0));
  },
  
  getDischarge: async (id) => {
    const d = await getDoc(doc(db, 'discharges', id));
    if (!d.exists()) throw new Error('Discharge not found');
    return { id: d.id, ...d.data() };
  },
  
  createDischarge: async (data) => {
    const docRef = await addDoc(collection(db, 'discharges'), {
      ...data,
      created_at: Date.now(),
      updated_at: Date.now()
    });
    return { message: 'Created', id: docRef.id };
  },
  
  updateDischarge: async (id, data) => {
    await updateDoc(doc(db, 'discharges', id), {
      ...data,
      updated_at: Date.now()
    });
    return { message: 'Updated' };
  },
  
  deleteDischarge: async (id) => {
    await deleteDoc(doc(db, 'discharges', id));
  },

  // Templates
  getTemplates: async () => {
    const snapshot = await getDocs(collection(db, 'templates'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },
  
  createTemplate: async (name, data) => {
    const docRef = await addDoc(collection(db, 'templates'), {
      name,
      data,
      created_at: Date.now()
    });
    return { id: docRef.id };
  },
  
  deleteTemplate: async (id) => {
    await deleteDoc(doc(db, 'templates', id));
  },

  // Signatures
  getSignatures: async () => {
    const snapshot = await getDocs(collection(db, 'signatures'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },
  
  createSignature: async (label, role_type, image_data) => {
    let image_url = image_data;
    if (image_data.startsWith('data:image')) {
      const storageRef = ref(storage, "signatures/sig_" + Date.now());
      await uploadString(storageRef, image_data, 'data_url');
      image_url = await getDownloadURL(storageRef);
    }
    
    const docRef = await addDoc(collection(db, 'signatures'), {
      label,
      role_type,
      image_data: image_url,
      created_at: Date.now()
    });
    return { id: docRef.id };
  },
  
  deleteSignature: async (id) => {
    await deleteDoc(doc(db, 'signatures', id));
  }
};
