import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Friends() {
  const { user, token } = useAuth();
  const [friends, setFriends] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'friends' | 'requests'>('friends');

  useEffect(() => {
    if (user && token) {
      loadData();
    }
  }, [user, token]);

  const loadData = async () => {
    if (!token) return;
    try {
      const [friendsRes, requestsRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/friends/list`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${BACKEND_URL}/api/friends/requests`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setFriends(friendsRes.data);
      setRequests(requestsRes.data);
    } catch (error) {
      console.error('Error loading friends:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (!token) return;
    try {
      await axios.post(`${BACKEND_URL}/api/friends/accept/${requestId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      Alert.alert('Başarılı!', 'Arkadaşlık isteği kabul edildi! 💜');
      loadData();
    } catch (error) {
      Alert.alert('Hata', 'İstek kabul edilemedi');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!token) return;
    try {
      await axios.post(`${BACKEND_URL}/api/friends/reject/${requestId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      Alert.alert('İşlem Tamamlandı', 'İstek reddedildi');
      loadData();
    } catch (error) {
      Alert.alert('Hata', 'İstek reddedilemedi');
    }
  };

  const handleRemoveFriend = (friendId: string, friendUsername: string) => {
    Alert.alert(
      'Arkadaşlıktan Çıkar',
      `@${friendUsername} kişisini arkadaşlarından çıkarmak istediğinden emin misin?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Çıkar',
          style: 'destructive',
          onPress: async () => {
            if (!token) return;
            try {
              await axios.delete(`${BACKEND_URL}/api/friends/remove/${friendId}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              Alert.alert('Tamamlandı', 'Arkadaşlıktan çıkarıldı');
              loadData();
            } catch (error) {
              Alert.alert('Hata', 'İşlem gerçekleştirilemedi');
            }
          }
        }
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={[styles.container, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator size="large" color="#8A2BE2" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} style={styles.header}>
        <Text style={styles.headerTitle}>Arkadaşlar</Text>
        <View style={styles.headerStats}>
          <View style={styles.statBadge}>
            <Ionicons name="people" size={16} color="#FFF" />
            <Text style={styles.statText}>{friends.length}</Text>
          </View>
          {requests.length > 0 && (
            <View style={[styles.statBadge, {backgroundColor: '#FF3B30'}]}>
              <Ionicons name="notifications" size={16} color="#FFF" />
              <Text style={styles.statText}>{requests.length}</Text>
            </View>
          )}
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'friends' && styles.tabActive]}
          onPress={() => setActiveTab('friends')}
        >
          <Ionicons name="people" size={20} color={activeTab === 'friends' ? '#8A2BE2' : '#999'} />
          <Text style={[styles.tabText, activeTab === 'friends' && styles.tabTextActive]}>
            Arkadaşlarım ({friends.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tab, activeTab === 'requests' && styles.tabActive]}
          onPress={() => setActiveTab('requests')}
        >
          <Ionicons name="heart" size={20} color={activeTab === 'requests' ? '#8A2BE2' : '#999'} />
          <Text style={[styles.tabText, activeTab === 'requests' && styles.tabTextActive]}>
            İstekler ({requests.length})
          </Text>
          {requests.length > 0 && (
            <View style={styles.notificationDot} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#8A2BE2" />}
      >
        {activeTab === 'friends' ? (
          friends.length > 0 ? (
            friends.map((friend, index) => (
              <Animatable.View 
                key={friend.user_id} 
                animation="fadeInUp" 
                duration={500}
                delay={index * 100}
                style={styles.friendCard}
              >
                <View style={styles.friendAvatar}>
                  <Ionicons name="person" size={28} color="#8A2BE2" />
                </View>
                <View style={styles.friendInfo}>
                  <Text style={styles.friendUsername}>@{friend.username}</Text>
                  <View style={styles.friendMeta}>
                    <Ionicons name="time-outline" size={14} color="#999" />
                    <Text style={styles.friendSince}>
                      {new Date(friend.since).toLocaleDateString('tr-TR')} tarihinden beri
                    </Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.removeBtn}
                  onPress={() => handleRemoveFriend(friend.user_id, friend.username)}
                >
                  <Ionicons name="heart-dislike" size={20} color="#FF3B30" />
                </TouchableOpacity>
              </Animatable.View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={80} color="#8A2BE2" />
              <Text style={styles.emptyTitle}>Henüz arkadaşın yok</Text>
              <Text style={styles.emptyDesc}>Hikayelere göz at ve arkadaş ekle!</Text>
            </View>
          )
        ) : (
          requests.length > 0 ? (
            requests.map((request, index) => (
              <Animatable.View 
                key={request._id} 
                animation="fadeInUp" 
                duration={500}
                delay={index * 100}
                style={styles.requestCard}
              >
                <View style={styles.requestAvatar}>
                  <Ionicons name="person" size={28} color="#8A2BE2" />
                </View>
                <View style={styles.requestInfo}>
                  <Text style={styles.requestUsername}>@{request.from_username}</Text>
                  <Text style={styles.requestText}>seni arkadaş olarak eklemek istiyor</Text>
                  <Text style={styles.requestTime}>
                    {new Date(request.created_at).toLocaleDateString('tr-TR')}
                  </Text>
                </View>
                <View style={styles.requestActions}>
                  <TouchableOpacity 
                    style={styles.acceptBtn}
                    onPress={() => handleAcceptRequest(request._id)}
                  >
                    <Ionicons name="heart" size={22} color="#FFF" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.rejectBtn}
                    onPress={() => handleRejectRequest(request._id)}
                  >
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>
              </Animatable.View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="heart-outline" size={80} color="#8A2BE2" />
              <Text style={styles.emptyTitle}>Henüz istek yok</Text>
              <Text style={styles.emptyDesc}>Arkadaşlık isteklerin burada görünecek</Text>
            </View>
          )
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  headerStats: { flexDirection: 'row', gap: 8 },
  statBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, gap: 4 },
  statText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  
  tabs: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15, gap: 8, position: 'relative' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: '#8A2BE2' },
  tabText: { fontSize: 15, color: '#999', fontWeight: '500' },
  tabTextActive: { color: '#8A2BE2', fontWeight: '600' },
  notificationDot: { position: 'absolute', top: 10, right: 60, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },
  
  content: { flex: 1 },
  
  friendCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 15, borderRadius: 15, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  friendAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  friendInfo: { flex: 1 },
  friendUsername: { fontSize: 17, fontWeight: '600', color: '#333', marginBottom: 4 },
  friendMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  friendSince: { fontSize: 13, color: '#999' },
  removeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#FF3B30', justifyContent: 'center', alignItems: 'center' },
  
  requestCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 15, borderRadius: 15, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  requestAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  requestInfo: { flex: 1 },
  requestUsername: { fontSize: 17, fontWeight: '600', color: '#333', marginBottom: 3 },
  requestText: { fontSize: 14, color: '#666', marginBottom: 4 },
  requestTime: { fontSize: 12, color: '#999' },
  requestActions: { flexDirection: 'row', gap: 8 },
  acceptBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#00C853', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 },
  rejectBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF3B30', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 },
  
  emptyState: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginTop: 20 },
  emptyDesc: { fontSize: 15, color: '#999', marginTop: 10, textAlign: 'center' },
});
