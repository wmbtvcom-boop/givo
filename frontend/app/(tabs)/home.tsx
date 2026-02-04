import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity, Image, Alert, Dimensions, TouchableWithoutFeedback } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import { Video } from 'expo-av';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Story Card Component
const StoryCard = ({ story, user, onLike, onComment, onDelete, onUserProfile }: any) => {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [modalMediaIndex, setModalMediaIndex] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [imageScale, setImageScale] = useState(1);
  const mediaArray = Array.isArray(story.media_uri) ? story.media_uri : [story.media_uri];
  const lastTap = useRef<number>(0);
  const lastImageTap = useRef<number>(0);
  const videoRefs = useRef<any[]>([]);
  const modalVideoRef = useRef<any>(null);

  const pauseAllVideos = () => {
    videoRefs.current.forEach(ref => {
      if (ref) {
        ref.pauseAsync().catch(() => {});
      }
    });
    if (modalVideoRef.current) {
      modalVideoRef.current.pauseAsync().catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      videoRefs.current.forEach(ref => {
        if (ref) {
          ref.stopAsync().catch(() => {});
        }
      });
      if (modalVideoRef.current) {
        modalVideoRef.current.stopAsync().catch(() => {});
      }
    };
  }, []);

  const handleDoubleTap = () => {
    const now = Date.now();
    if (lastTap.current && now - lastTap.current < 300) {
      onLike(story._id);
    }
    lastTap.current = now;
  };

  const handleImageDoubleTap = () => {
    const now = Date.now();
    if (lastImageTap.current && now - lastImageTap.current < 300) {
      setImageScale(imageScale === 1 ? 2.5 : 1);
    }
    lastImageTap.current = now;
  };

  const openMediaPreview = (index: number) => {
    pauseAllVideos();
    setModalMediaIndex(index);
    setImageScale(1);
    setShowMediaModal(true);
  };

  const closeMediaPreview = () => {
    if (modalVideoRef.current) {
      modalVideoRef.current.stopAsync().catch(() => {});
    }
    setImageScale(1);
    setShowMediaModal(false);
  };

  return (
    <View style={styles.storyCard}>
      <View style={styles.storyHeader}>
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => onUserProfile({ user_id: story.user_id, username: story.username })}
        >
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color="#8A2BE2" />
          </View>
          <View>
            <Text style={styles.username}>@{story.username}</Text>
            {mediaArray.length > 1 && (
              <Text style={{fontSize: 11, color: '#999'}}>
                {mediaArray.length} medya
              </Text>
            )}
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => setShowMenu(!showMenu)}>
          <Ionicons name="ellipsis-vertical" size={22} color="#333" />
        </TouchableOpacity>
      </View>

      {showMenu && (
        <View style={styles.menuDropdown}>
          {story.user_id === user?._id || story.user_id === user?.id ? (
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                Alert.alert('Hikayeyi Sil', 'Bu hikayeyi silmek istediğinden emin misin?', [
                  { text: 'İptal', style: 'cancel' },
                  { text: 'Sil', style: 'destructive', onPress: () => onDelete(story._id) }
                ]);
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#FF3B30" />
              <Text style={[styles.menuText, {color: '#FF3B30'}]}>Sil</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                Alert.alert('Rapor', 'Hikaye raporlandı');
              }}
            >
              <Ionicons name="flag-outline" size={20} color="#FF3B30" />
              <Text style={[styles.menuText, {color: '#FF3B30'}]}>Rapor Et</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={styles.mediaContainer}>
        {mediaArray.length > 1 ? (
          <ScrollView 
            horizontal 
            pagingEnabled 
            showsHorizontalScrollIndicator={false}
            onScroll={() => pauseAllVideos()}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const index = Math.round(e.nativeEvent.contentOffset.x / (SCREEN_WIDTH - 40));
              setCurrentMediaIndex(index);
            }}
            style={{width: '100%', height: '100%'}}
          >
            {mediaArray.map((uri: string, idx: number) => {
              const isVideo = uri.includes('.mp4') || uri.includes('.mov') || uri.includes('video');
              return (
                <View key={idx} style={{width: SCREEN_WIDTH - 40, height: 300}}>
                  <TouchableWithoutFeedback onPress={() => isVideo ? handleDoubleTap() : openMediaPreview(idx)}>
                    <View style={{width: '100%', height: '100%'}}>
                      {isVideo ? (
                        <Video
                          ref={(ref) => { if (ref) videoRefs.current[idx] = ref; }}
                          source={{ uri }}
                          style={{width: '100%', height: '100%'}}
                          useNativeControls
                          resizeMode="contain"
                          shouldPlay={false}
                        />
                      ) : (
                        <Image source={{ uri }} style={{width: '100%', height: '100%'}} resizeMode="cover" />
                      )}
                    </View>
                  </TouchableWithoutFeedback>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <TouchableWithoutFeedback onPress={() => {
            const isVideo = mediaArray[0]?.includes('.mp4') || mediaArray[0]?.includes('.mov') || mediaArray[0]?.includes('video');
            if (isVideo) {
              handleDoubleTap();
            } else {
              openMediaPreview(0);
            }
          }}>
            <View style={{width: '100%', height: 300}}>
              {mediaArray[0]?.includes('.mp4') || mediaArray[0]?.includes('.mov') || mediaArray[0]?.includes('video') ? (
                <Video
                  ref={(ref) => { if (ref) videoRefs.current[0] = ref; }}
                  source={{ uri: mediaArray[0] }}
                  style={{width: '100%', height: 300}}
                  useNativeControls
                  resizeMode="contain"
                  shouldPlay={false}
                />
              ) : (
                <Image source={{ uri: mediaArray[0] }} style={{width: '100%', height: 300}} resizeMode="cover" />
              )}
            </View>
          </TouchableWithoutFeedback>
        )}
        
        {mediaArray.length > 1 && (
          <View style={styles.mediaCounter}>
            <Text style={styles.mediaCounterText}>
              {currentMediaIndex + 1}/{mediaArray.length}
            </Text>
          </View>
        )}
      </View>

      {story.comment && <Text style={styles.comment}>{story.comment}</Text>}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => { pauseAllVideos(); onLike(story._id); }}>
          <Ionicons 
            name={story.likes.includes(user?._id || user?.id || '') ? 'heart' : 'heart-outline'} 
            size={24} 
            color={story.likes.includes(user?._id || user?.id || '') ? '#FF3B30' : '#333'} 
          />
          <Text style={styles.actionText}>{story.likes.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => { pauseAllVideos(); onComment(story); }}>
          <Ionicons name="chatbubble-outline" size={22} color="#333" />
          <Text style={styles.actionText}>{story.comments.length}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showMediaModal} transparent={true} animationType="fade" onRequestClose={closeMediaPreview}>
        <View style={{flex: 1, backgroundColor: '#000'}}>
          <TouchableOpacity 
            style={{position: 'absolute', top: 50, right: 20, zIndex: 100, backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: 25, padding: 12}}
            onPress={closeMediaPreview}
          >
            <Ionicons name="close" size={32} color="#FFF" />
          </TouchableOpacity>
          
          <View style={{position: 'absolute', top: 50, left: 20, zIndex: 100, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 15, paddingHorizontal: 15, paddingVertical: 8}}>
            <Text style={{color: '#FFF', fontSize: 12, fontWeight: '500'}}>
              {imageScale === 1 ? 'Çift tıkla = Zoom' : 'Zoom: 2.5x'}
            </Text>
          </View>
          
          {mediaArray.length > 0 && (
            <ScrollView 
              horizontal 
              pagingEnabled={imageScale === 1}
              scrollEnabled={imageScale === 1}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                if (imageScale === 1) {
                  const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                  setModalMediaIndex(index);
                  if (modalVideoRef.current) {
                    modalVideoRef.current.pauseAsync().catch(() => {});
                  }
                }
              }}
              style={{flex: 1}}
            >
              {mediaArray.map((uri: string, idx: number) => {
                const isVideo = uri.includes('.mp4') || uri.includes('.mov') || uri.includes('video');
                return (
                  <View key={idx} style={{width: SCREEN_WIDTH, height: '100%', justifyContent: 'center', alignItems: 'center'}}>
                    {isVideo ? (
                      <Video
                        ref={modalVideoRef}
                        source={{ uri }}
                        style={{width: SCREEN_WIDTH, height: '70%'}}
                        useNativeControls
                        resizeMode="contain"
                        shouldPlay={idx === modalMediaIndex}
                      />
                    ) : (
                      <TouchableWithoutFeedback onPress={handleImageDoubleTap}>
                        <Image 
                          source={{ uri }} 
                          style={{width: SCREEN_WIDTH * imageScale, height: '80%', transform: [{ scale: imageScale }]}} 
                          resizeMode="contain" 
                        />
                      </TouchableWithoutFeedback>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
          
          {mediaArray.length > 1 && (
            <View style={{position: 'absolute', bottom: 50, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20}}>
              <Text style={{color: '#FFF', fontSize: 16, fontWeight: '600'}}>
                {modalMediaIndex + 1}/{mediaArray.length}
              </Text>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

export default function Home() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showUserProfileModal, setShowUserProfileModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState<any>(null);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [friendshipStatus, setFriendshipStatus] = useState<string>('');
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    if (token) {
      loadAllStories();
    }
  }, [token]);

  useEffect(() => {
    if (selectedUser && token) {
      loadFriendshipStatus();
    }
  }, [selectedUser]);

  const loadAllStories = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories/public`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data || []);
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadFriendshipStatus = async () => {
    if (!token || !selectedUser?.user_id) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/friends/status/${selectedUser.user_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFriendshipStatus(response.data.status);
    } catch (error) {
      console.error('Error loading friendship status:', error);
    }
  };

  const handleLike = async (storyId: string) => {
    if (!token) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${storyId}/like`, {}, 
        { headers: { Authorization: `Bearer ${token}` } });
      loadAllStories();
    } catch (error) {
      console.error('Error liking story:', error);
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
      loadAllStories();
    } catch (error) {
      console.error('Error commenting:', error);
    }
  };

  const handleDelete = async (storyId: string) => {
    if (!token) return;
    try {
      await axios.delete(`${BACKEND_URL}/api/stories/${storyId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      Alert.alert('Başarılı', 'Hikaye silindi!');
      loadAllStories();
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'Hikaye silinemedi');
    }
  };

  const handleUserProfile = (userData: any) => {
    setSelectedUser(userData);
    setShowUserProfileModal(true);
  };

  const handleSendFriendRequest = async () => {
    if (!token || !selectedUser) return;
    try {
      await axios.post(`${BACKEND_URL}/api/friends/request`, 
        { to_user: selectedUser.user_id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert('Başarılı', 'Arkadaşlık isteği gönderildi!');
      setShowUserProfileModal(false);
      loadFriendshipStatus();
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'İstek gönderilemedi');
    }
  };

  const handleChatWithUser = () => {
    setShowUserProfileModal(false);
    router.push({
      pathname: '/(tabs)/chat',
      params: { userId: selectedUser.user_id, username: selectedUser.username }
    });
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
          stories.map((story) => (
            <StoryCard 
              key={story._id}
              story={story}
              user={user}
              onLike={handleLike}
              onComment={(s: any) => { setSelectedStory(s); setShowCommentModal(true); }}
              onDelete={handleDelete}
              onUserProfile={handleUserProfile}
            />
          ))
        ) : (
          <View style={{alignItems: 'center', paddingVertical: 60}}>
            <Ionicons name="globe-outline" size={80} color="#8A2BE2" />
            <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20}}>Henüz Hikaye Yok</Text>
            <Text style={{fontSize: 15, color: '#666', marginTop: 10}}>İlk hikayeyi sen paylaş!</Text>
          </View>
        )}
      </ScrollView>

      {/* Comment Modal */}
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
              {selectedStory?.comments.map((c: any, i: number) => (
                <View key={i} style={{marginBottom: 15}}>
                  <Text style={{fontSize: 14, fontWeight: '600', color: '#8A2BE2'}}>@{c.username}</Text>
                  <Text style={{fontSize: 14, color: '#333', marginTop: 3}}>{c.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{flexDirection: 'row', gap: 10, marginTop: 15}}>
              <TextInput 
                style={{flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10}} 
                placeholder="Yorum yaz..." 
                value={commentText} 
                onChangeText={setCommentText} 
              />
              <TouchableOpacity onPress={submitComment}>
                <Ionicons name="send" size={24} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* User Profile Modal */}
      <Modal visible={showUserProfileModal} animationType="slide" transparent={true}>
        <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'}}>
          <View style={{backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25}}>
            <View style={{alignItems: 'center', marginBottom: 25}}>
              <View style={{width: 100, height: 100, borderRadius: 50, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center', marginBottom: 15}}>
                <Ionicons name="person" size={50} color="#8A2BE2" />
              </View>
              <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333'}}>@{selectedUser?.username}</Text>
              
              <TouchableOpacity 
                style={{position: 'absolute', right: 0, top: 0}}
                onPress={() => setShowUserProfileModal(false)}
              >
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={{flexDirection: 'row', gap: 12, marginBottom: 20}}>
              <TouchableOpacity 
                style={{flex: 1, backgroundColor: '#00C853', padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8}}
                onPress={handleChatWithUser}
              >
                <Ionicons name="chatbubble" size={20} color="#FFF" />
                <Text style={{color: '#FFF', fontSize: 15, fontWeight: '600'}}>Mesaj Gönder</Text>
              </TouchableOpacity>

              {friendshipStatus !== 'friends' && (
                <TouchableOpacity 
                  style={{flex: 1, backgroundColor: '#8A2BE2', padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8}}
                  onPress={handleSendFriendRequest}
                  disabled={friendshipStatus === 'request_sent'}
                >
                  <Ionicons name="heart" size={20} color="#FFF" />
                  <Text style={{color: '#FFF', fontSize: 15, fontWeight: '600'}}>
                    {friendshipStatus === 'request_sent' ? 'İstek Gönderildi' : 'Arkadaş Ekle'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  content: { flex: 1 },
  
  storyCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 15, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  storyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  username: { fontSize: 16, fontWeight: '600', color: '#333' },
  mediaContainer: { width: '100%', height: 300, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  mediaCounter: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15 },
  mediaCounterText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  comment: { padding: 15, fontSize: 14, color: '#333' },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0', gap: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 14, color: '#666', fontWeight: '600' },
  
  menuDropdown: { backgroundColor: '#FFF', marginHorizontal: 15, marginBottom: 10, borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 15, gap: 12 },
  menuText: { fontSize: 15, color: '#333', fontWeight: '500' },
});
