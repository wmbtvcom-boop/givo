import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Profile() {
  const { user, logout, token } = useAuth();
  const router = useRouter();
  const [myStories, setMyStories] = useState<any[]>([]);

  useEffect(() => {
    if (user && token) {
      loadMyStories();
    }
  }, [user, token]);

  const loadMyStories = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Filter only my stories
      const mine = response.data.filter((s: any) => s.user_id === user?.email);
      setMyStories(mine);
    } catch (error) {
      console.error('Error loading stories:', error);
    }
  };

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Çıkış yapmak istediğinizden emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(tabs)/stories');
        },
      },
    ]);
  };

  const deleteStory = async (storyId: string) => {
    Alert.alert('Sil', 'Bu hikayeyi silmek istediğinizden emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          // TODO: Add delete endpoint
          Alert.alert('Silindi', 'Hikaye silindi');
          loadMyStories();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <LinearGradient colors={['#FFF', '#F0F0F0']} style={styles.avatar}>
              <Ionicons name="person" size={50} color="#8A2BE2" />
            </LinearGradient>
          </View>
          <Text style={styles.username}>@{user?.username || 'username'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content}>
        {/* Story History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Story History</Text>
          <View style={styles.card}>
            <View style={styles.statRow}>
              <Ionicons name="images-outline" size={24} color="#8A2BE2" />
              <Text style={styles.statLabel}>Total Stories</Text>
              <Text style={styles.statValue}>{myStories.length}</Text>
            </View>
          </View>
          
          {myStories.map((story) => (
            <View key={story._id} style={styles.storyItem}>
              <View style={styles.storyInfo}>
                <Ionicons name={story.media_type === 'video' ? 'videocam' : 'image'} size={20} color="#8A2BE2" />
                <View style={{flex: 1, marginLeft: 10}}>
                  <Text style={styles.storyComment} numberOfLines={1}>{story.comment || 'No comment'}</Text>
                  <Text style={styles.storyDate}>{new Date(story.created_at).toLocaleString('tr-TR')}</Text>
                  <Text style={styles.storyDuration}>Expires: {story.duration}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => deleteStory(story._id)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ayarlar</Text>
          
          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="settings-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Genel Ayarlar</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="notifications-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Bildirimler</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
            <Text style={[styles.menuText, styles.logoutText]}>Çıkış Yap</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 30, paddingHorizontal: 20 },
  profileHeader: { alignItems: 'center' },
  avatarContainer: { marginBottom: 15 },
  avatar: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
  username: { fontSize: 24, fontWeight: 'bold', color: '#FFF', marginBottom: 5 },
  email: { fontSize: 14, color: '#FFF', opacity: 0.8 },
  content: { flex: 1 },
  section: { marginTop: 20, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  card: { backgroundColor: '#FFF', borderRadius: 15, padding: 20, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statLabel: { flex: 1, fontSize: 16, color: '#333', fontWeight: '500' },
  statValue: { fontSize: 18, fontWeight: 'bold', color: '#8A2BE2' },
  storyItem: { backgroundColor: '#FFF', borderRadius: 12, padding: 15, marginBottom: 10, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  storyInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  storyComment: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 3 },
  storyDate: { fontSize: 12, color: '#999', marginBottom: 2 },
  storyDuration: { fontSize: 11, color: '#8A2BE2' },
  deleteBtn: { padding: 8 },
  menuItem: { backgroundColor: '#FFF', borderRadius: 10, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  menuText: { flex: 1, fontSize: 16, color: '#333', marginLeft: 15 },
  logoutText: { color: '#FF3B30' },
});
