import AsyncStorage from '@react-native-async-storage/async-storage';

export const readSecret = (key) => AsyncStorage.getItem(key);
export const writeSecret = (key, value) => AsyncStorage.setItem(key, value);
export const deleteSecret = (key) => AsyncStorage.removeItem(key);
