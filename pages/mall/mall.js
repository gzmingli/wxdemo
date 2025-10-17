// pages/index/index.js
Page({
  data: {
    records: [],
    selectedDate: '',
    amount: '',
    headerHeight: 0
  },

  onLoad() {
    // 设置默认日期为今天
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;
    
    this.setData({
      selectedDate: dateString
    });
    
    // 从本地存储加载数据并生成最近30天记录
    this.loadRecords();
    
    // 计算顶部固定区域高度
    this.calculateHeaderHeight();
  },

  calculateHeaderHeight() {
    const query = wx.createSelectorQuery();
    query.select('.fixed-header').boundingClientRect();
    query.exec((res) => {
      if (res[0]) {
        this.setData({
          headerHeight: res[0].height
        });
      } else {
        this.setData({
          headerHeight: (90 + 80) * 0.5
        });
      }
    });
  },

  loadRecords() {
    const storedRecords = wx.getStorageSync('wechat-merchant-records') || [];
    
    // 生成最近30天的日期数组
    const recent30Days = this.generateRecent30Days();
    
    // 合并存储的记录和最近30天的日期
    const mergedRecords = this.mergeRecordsWithRecentDays(storedRecords, recent30Days);
    
    this.setData({
      records: this.formatRecords(mergedRecords)
    });
  },

  // 生成最近30天的日期数组
  generateRecent30Days() {
    const dates = [];
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      
      dates.push(dateString);
    }
    
    return dates;
  },

  // 合并存储的记录和最近30天的日期
  mergeRecordsWithRecentDays(storedRecords, recentDays) {
    const mergedRecords = [];
    
    // 遍历最近30天的日期
    for (const date of recentDays) {
      // 查找该日期是否有存储的记录
      const existingRecord = storedRecords.find(record => record.date === date);
      
      if (existingRecord) {
        // 如果有存储的记录，使用存储的记录
        mergedRecords.push(existingRecord);
      } else {
        // 如果没有存储的记录，创建默认记录
        mergedRecords.push({
          date: date,
          amount: 0.00,
          count: 0,
          refund: 0
        });
      }
    }
    
    return mergedRecords;
  },

  formatRecords(records) {
    const todayString = this.getTodayString();
    
    return records.map(record => {
      const isToday = record.date === todayString;
      const dateObj = new Date(record.date);
      const month = dateObj.getMonth() + 1;
      const day = dateObj.getDate();
      
      let dateTitle = '';
      if (isToday) {
        dateTitle = '今天';
      } else {
        dateTitle = `${month}月${day}日`;
      }
      
      let detail = '';
      if (record.count > 0) {
        detail = `收款${record.count}笔，退款${record.refund || 0}笔`;
      } else {
        detail = isToday ? '今日暂无交易' : '当日无交易';
      }
      
      // 确保金额是数字类型
      const amount = parseFloat(record.amount) || 0;
      
      return {
        ...record,
        dateTitle,
        detail,
        amount: amount,
        formattedAmount: amount.toFixed(2)
      };
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  getTodayString() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  onDateChange(e) {
    this.setData({
      selectedDate: e.detail.value
    });
  },

  onAmountInput(e) {
    this.setData({
      amount: e.detail.value
    });
  },

  addRecord() {
    const { selectedDate, amount } = this.data;
    
    // 允许输入0，只检查是否为有效数字
    if (!selectedDate || amount === '' || isNaN(amount) || amount < 0) {
      wx.showToast({
        title: '请输入有效的日期和金额',
        icon: 'none'
      });
      return;
    }
    
    const amountNum = parseFloat(amount);
    
    // 从本地存储获取最新记录
    const storedRecords = wx.getStorageSync('wechat-merchant-records') || [];
    
    // 查找是否已存在该日期的记录
    let existingRecordIndex = -1;
    for (let i = 0; i < storedRecords.length; i++) {
      if (storedRecords[i].date === selectedDate) {
        existingRecordIndex = i;
        break;
      }
    }
    
    if (existingRecordIndex !== -1) {
      // 更新现有记录
      storedRecords[existingRecordIndex].amount += amountNum;
      storedRecords[existingRecordIndex].count += 1;
    } else {
      // 添加新记录
      storedRecords.push({
        date: selectedDate,
        amount: amountNum,
        count: 1,
        refund: 0
      });
    }
    
    // 保存到本地存储
    wx.setStorageSync('wechat-merchant-records', storedRecords);
    
    // 重新加载记录（包含最近30天）
    this.loadRecords();
    
    // 清空金额输入
    this.setData({
      amount: ''
    });
    
    wx.showToast({
      title: '添加记录成功',
      icon: 'success'
    });
  },

  goBack() {
    wx.navigateBack({
      delta: 1
    });
  }
})