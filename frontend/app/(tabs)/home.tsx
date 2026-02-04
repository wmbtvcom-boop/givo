import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

// Import StoryCard from stories (we'll need to export it)
// For now, just show a simple feed

export default function Home() {
  const { user, token } = useAuth();
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (token) {
      loadAllStories();
    }
  }, [token]);

  const loadAllStories = async () => {
    if (!token) return;
    try {
      // Create a new endpoint for all public stories
      const response = await axios.get(`${BACKEND_URL}/api/stories/public`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data || []);
    } catch (error) {
      console.error('Error loading stories:', error);
      // Fallback to regular stories endpoint
      try {
        const response = await axios.get(`${BACKEND_URL}/api/stories`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStories(response.data || []);
      } catch (err) {
        console.error('Fallback also failed:', err);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <Ionicons name="home" size={28} color="#FFF" />
        <Text style={styles.headerTitle}>Ana Sayfa</Text>
        <View style={{width: 28}} />
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        contentContainerStyle={{paddingTop: 20, paddingBottom: 100}}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadAllStories(); }} tintColor="#8A2BE2" />}
      >
        {loading ? (
          <View style={{padding: 40, alignItems: 'center'}}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : stories.length > 0 ? (
          <View style={{alignItems: 'center', paddingHorizontal: 20}}>
            <Ionicons name="globe-outline" size={60} color="#8A2BE2" />
            <Text style={{fontSize: 22, fontWeight: 'bold', color: '#333', marginTop: 15}}>
              Tüm Hikayeler
            </Text>
            <Text style={{fontSize: 15, color: '#666', marginTop: 8, textAlign: 'center'}}>
              {stories.length} hikaye bulundu
            </Text>
            <Text style={{fontSize: 13, color: '#999', marginTop: 15, textAlign: 'center'}}>
              Arkadaşlarını görmek için "Hikayeler" tab'ına git
            </Text>
          </View>
        ) : (
          <View style={{alignItems: 'center', paddingVertical: 60}}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20}}>Henüz Hikaye Yok</Text>
            <Text style={{fontSize: 15, color: '#666', marginTop: 10}}>İlk hikayeyi sen paylaş!</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  content: { flex: 1 },
});
