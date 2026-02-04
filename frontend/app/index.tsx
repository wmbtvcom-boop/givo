import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function Index() {
  const { loading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      // Eğer kullanıcı giriş yapmamışsa login'e yönlendir
      if (!user) {
        router.replace('/(auth)/login');
      } else {
        // Kullanıcı varsa stories sayfasına yönlendir
        router.replace('/(tabs)/stories');
      }
    }
  }, [loading, user]);

  return (
    <LinearGradient
      colors={['#8A2BE2', '#4169E1']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <ActivityIndicator size="large" color="#FFFFFF" />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});