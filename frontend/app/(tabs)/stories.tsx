import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator, Modal, TextInput, TouchableWithoutFeedback, KeyboardAvoidingView, Platform, Alert, Clipboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Story {
  _id: string;
  user_id: string;
  username: string;
  media_uri: string;
  media_type: string;
  comment?: string;
  budget?: number;
  likes: string[];
  comments: any[];
  donations: any[];
  created_at: string;
}

export default function Stories() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [commentText, setCommentText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [doubleTapVisible, setDoubleTapVisible] = useState<{[key: string]: boolean}>({});
  const [likeHearts, setLikeHearts] = useState<{[key: string]: boolean}>({});
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<any>(null);
  const lastTap = useRef<{[key: string]: number}>({});

  useEffect(() => {
    if (user && token) loadStories();
  }, [user, token]);

  const loadStories = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDoubleTap = async (storyId: string) => {
    const now = Date.now();
    if (lastTap.current[storyId] && now - lastTap.current[storyId] < 300) {
      setDoubleTapVisible(prev => ({ ...prev, [storyId]: true }));
      setTimeout(() => setDoubleTapVisible(prev => ({ ...prev, [storyId]: false })), 1500);
      await handleLike(storyId, false);
    }
    lastTap.current[storyId] = now;
  };

  const handleLike = async (storyId: string, fromButton: boolean = false) => {
    if (!token) return;
    if (fromButton) {
      setLikeHearts(prev => ({ ...prev, [storyId]: true }));
      setTimeout(() => setLikeHearts(prev => ({ ...prev, [storyId]: false })), 1500);
    }
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${storyId}/like`, {}, 
        { headers: { Authorization: `Bearer ${token}` } });
      loadStories();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const submitComment = async () => {
    if (!token || !selectedStory || !commentText.trim()) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${selectedStory._id}/comment`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } });
      setCommentText('');
      setShowCommentModal(false);
      loadStories();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const searchResults = searchQuery 
    ? stories.filter(s => s.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
        s.comment?.toLowerCase().includes(searchQuery.toLowerCase()))
    : stories;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <Text style={styles.headerTitle}>Hikayeler</Text>
        <TouchableOpacity onPress={() => setShowSearchModal(true)} style={styles.searchBtn}>
          <Ionicons name="search" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadStories(); }} tintColor="#8A2BE2" />}>
        {loading ? (
          <View style={{padding: 40, alignItems: 'center'}}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : stories.length > 0 ? (
          stories.map((story) => (
            <View key={story._id} style={styles.storyCard}>
              <View style={styles.storyHeader}>
                <TouchableOpacity 
                  style={styles.userInfo} 
                  onPress={() => {
                    setSelectedUserProfile({ username: story.username, user_id: story.user_id });
                    setShowProfileModal(true);
                  }}
                >
                  <View style={styles.avatar}><Ionicons name="person" size={20} color="#8A2BE2" /></View>
                  <Text style={styles.username}>@{story.username}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowMenu(showMenu === story._id ? null : story._id)}>
                  <Ionicons name="ellipsis-vertical" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {showMenu === story._id && (
                <View style={styles.menu}>
                  {story.user_id === user?.email ? (
                    <TouchableOpacity style={styles.menuItem} onPress={() => Alert.alert('Delete', 'Hikaye silinecek')}>
                      <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                      <Text style={[styles.menuText, {color: '#FF3B30'}]}>Delete</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.menuItem} onPress={() => Alert.alert('Report', 'Rapor edildi')}>
                      <Ionicons name="flag-outline" size={20} color="#FF3B30" />
                      <Text style={[styles.menuText, {color: '#FF3B30'}]}>Report</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.menuItem} onPress={() => { Clipboard.setString(story.media_uri); Alert.alert('Copied', 'Link kopyalandı'); }}>
                    <Ionicons name="link-outline" size={20} color="#333" />
                    <Text style={styles.menuText}>Copy Link</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableWithoutFeedback onPress={() => handleDoubleTap(story._id)}>
                <View style={styles.mediaContainer}>
                  <Image source={{ uri: story.media_uri }} style={styles.mediaImage} resizeMode="cover" />
                  {story.media_type === 'video' && (
                    <View style={{position: 'absolute'}}>
                      <Ionicons name="play-circle" size={50} color="rgba(255,255,255,0.8)" />
                    </View>
                  )}
                  {doubleTapVisible[story._id] && (
                    <View style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', pointerEvents: 'none'}}>
                      <Animatable.Text animation="zoomIn" duration={400} style={{fontSize: 120}}>❤️</Animatable.Text>
                    </View>
                  )}
                  {likeHearts[story._id] && (
                    <View style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%', pointerEvents: 'none'}}>
                      {Array.from({length: 10}).map((_, i) => (
                        <Animatable.Text key={i} animation="fadeOutUp" delay={i * 50} duration={1500} style={{position: 'absolute', bottom: 0, left: `${Math.random() * 80 + 10}%`, fontSize: Math.random() * 20 + 25}}>
                          {['❤️', '💕', '💖'][Math.floor(Math.random() * 3)]}


      {/* User Profile Modal */}
      <Modal visible={showProfileModal} animationType="slide" transparent={true}>
        <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'}}>
          <View style={{backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20}}>
            {/* Profile Header */}
            <View style={{alignItems: 'center', marginBottom: 25}}>
              <View style={{width: 100, height: 100, borderRadius: 50, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center', marginBottom: 15}}>
                <Ionicons name="person" size={50} color="#8A2BE2" />
              </View>
              <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333'}}>@{selectedUserProfile?.username}</Text>
              
              {/* 3 Dots Menu */}
              <TouchableOpacity 
                style={{position: 'absolute', right: 0, top: 0, padding: 8}}
                onPress={() => {
                  Alert.alert(
                    'Options',
                    'Choose an action',
                    [
                      { text: 'Report User', onPress: () => Alert.alert('Reported', 'User reported'), style: 'destructive' },
                      { text: 'Block User', onPress: () => Alert.alert('Blocked', 'User blocked'), style: 'destructive' },
                      { text: 'Share Profile', onPress: () => Alert.alert('Share', 'Profile shared') },
                      { text: 'Mute Stories', onPress: () => Alert.alert('Muted', 'Stories muted') },
                      { text: 'Cancel', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {/* Action Buttons */}
            <View style={{flexDirection: 'row', gap: 10, marginBottom: 20}}>
              <TouchableOpacity 
                style={{flex: 1, backgroundColor: '#8A2BE2', padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8}}
                onPress={() => {
                  setShowProfileModal(false);
                  Alert.alert('View', `${selectedUserProfile?.username} hikayelerini görüntüle`);
                }}
              >
                <Ionicons name="eye" size={20} color="#FFF" />
                <Text style={{color: '#FFF', fontSize: 15, fontWeight: '600'}}>View</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={{flex: 1, backgroundColor: '#00C853', padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8}}
                onPress={() => {
                  setShowProfileModal(false);
                  router.push('/(tabs)/chat');
                }}
              >
                <Ionicons name="chatbubble" size={20} color="#FFF" />
                <Text style={{color: '#FFF', fontSize: 15, fontWeight: '600'}}>Chat</Text>
              </TouchableOpacity>
            </View>

            {/* User Stats */}
            <View style={{flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 15, borderTopWidth: 1, borderTopColor: '#F0F0F0'}}>
              <View style={{alignItems: 'center'}}>
                <Text style={{fontSize: 20, fontWeight: 'bold', color: '#333'}}>0</Text>
                <Text style={{fontSize: 12, color: '#999'}}>Posts</Text>
              </View>
              <View style={{alignItems: 'center'}}>
                <Text style={{fontSize: 20, fontWeight: 'bold', color: '#333'}}>0</Text>
                <Text style={{fontSize: 12, color: '#999'}}>Followers</Text>
              </View>
              <View style={{alignItems: 'center'}}>
                <Text style={{fontSize: 20, fontWeight: 'bold', color: '#333'}}>0</Text>
                <Text style={{fontSize: 12, color: '#999'}}>Following</Text>
              </View>
            </View>

            <TouchableOpacity 
              style={{backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 15}}
              onPress={() => setShowProfileModal(false)}
            >
              <Text style={{color: '#333', fontSize: 15, fontWeight: '600'}}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

                        </Animatable.Text>
                      ))}
                    </View>
                  )}
                </View>
              </TouchableWithoutFeedback>

              {story.comment && <Text style={{padding: 15, fontSize: 14, color: '#333'}}>{story.comment}</Text>}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleLike(story._id, true)}>
                  <Ionicons name={story.likes.includes(user?.email || '') ? 'heart' : 'heart-outline'} size={24} color={story.likes.includes(user?.email || '') ? '#FF3B30' : '#333'} />
                  <Text style={styles.actionText}>{story.likes.length}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedStory(story); setShowCommentModal(true); }}>
                  <Ionicons name="chatbubble-outline" size={22} color="#333" />
                  <Text style={styles.actionText}>{story.comments.length}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert('Donate', 'Bağış yapılacak')}>
                  <Ionicons name="cash-outline" size={22} color="#00C853" />
                  <Text style={styles.actionText}>Donate</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View style={{alignItems: 'center', paddingVertical: 60}}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20}}>Henüz Hikaye Yok</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={showCommentModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1, justifyContent: 'flex-end'}}>
          <TouchableWithoutFeedback onPress={() => setShowCommentModal(false)}>
            <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'}} />
          </TouchableWithoutFeedback>
          <View style={{backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, maxHeight: '70%'}}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15}}>
              <Text style={{fontSize: 18, fontWeight: 'bold'}}>Yorumlar</Text>
              <TouchableOpacity onPress={() => setShowCommentModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{maxHeight: 300}}>
              {selectedStory?.comments.map((c, i) => (
                <View key={i} style={{marginBottom: 15}}>
                  <Text style={{fontSize: 14, fontWeight: '600', color: '#8A2BE2'}}>@{c.username}</Text>
                  <Text style={{fontSize: 14, color: '#333', marginTop: 3}}>{c.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{flexDirection: 'row', gap: 10, marginTop: 15}}>
              <TextInput style={{flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10}} placeholder="Yorum yaz..." value={commentText} onChangeText={setCommentText} />
              <TouchableOpacity onPress={submitComment}>
                <Ionicons name="send" size={24} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={showSearchModal} animationType="slide">
        <View style={{flex: 1, backgroundColor: '#F5F5F5'}}>
          <LinearGradient colors={['#8A2BE2', '#4169E1']} style={{paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 15}}>
            <TouchableOpacity onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
              <Ionicons name="arrow-back" size={28} color="#FFF" />
            </TouchableOpacity>
            <View style={{flex: 1, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, gap: 10}}>
              <Ionicons name="search" size={20} color="#FFF" />
              <TextInput style={{flex: 1, color: '#FFF', fontSize: 16}} placeholder="Ara..." value={searchQuery} onChangeText={setSearchQuery} placeholderTextColor="rgba(255,255,255,0.7)" autoFocus />
            </View>
          </LinearGradient>
          <ScrollView>
            {searchResults.map(s => (
              <TouchableOpacity key={s._id} style={{flexDirection: 'row', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 12, borderRadius: 12, gap: 12}} onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
                <Image source={{ uri: s.media_uri }} style={{width: 60, height: 60, borderRadius: 8}} />
                <View style={{flex: 1}}>
                  <Text style={{fontSize: 16, fontWeight: '600'}}>@{s.username}</Text>
                  {s.comment && <Text style={{fontSize: 13, color: '#666'}} numberOfLines={1}>{s.comment}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  searchBtn: { padding: 8 },
  content: { flex: 1 },
  storyCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 20, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  storyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  username: { fontSize: 16, fontWeight: '600', color: '#333' },
  menu: { backgroundColor: '#FFF', marginHorizontal: 15, marginBottom: 10, borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  menuText: { fontSize: 15, color: '#333' },
  mediaContainer: { width: '100%', height: 300, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  mediaImage: { width: '100%', height: '100%' },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0', gap: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 14, color: '#666', fontWeight: '600' },
});
