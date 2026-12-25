import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';

export const readSecret = (key) => getItemAsync(key);
export const writeSecret = (key, value) => setItemAsync(key, value);
export const deleteSecret = (key) => deleteItemAsync(key);
