# 🌤️ 智能天气查询应用

基于Model Context Protocol (MCP) 服务的现代化天气查询应用，支持多种天气服务提供商，提供实时天气信息和优雅的用户体验。

## ✨ 功能特性

- 🌍 **多服务支持** - 集成和风天气、彩云天气等多种天气服务
- 🔄 **MCP协议** - 基于Model Context Protocol的标准化服务调用
- 📱 **响应式设计** - 完美适配桌面端和移动端
- ⚡ **实时查询** - 快速获取最新天气信息
- 💾 **智能缓存** - 5分钟缓存机制，减少API调用
- 🔁 **容错机制** - 自动重试和备用服务切换
- 🎨 **现代UI** - 渐变背景、毛玻璃效果、流畅动画
- 🌙 **深色模式** - 支持系统深色模式
- 🔍 **搜索建议** - 智能城市搜索建议

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/your-username/weather-mcp-app.git
cd weather-mcp-app
```

### 2. 配置API密钥

编辑 `script.js` 文件中的 `CONFIG.API_KEYS` 部分：

```javascript
const CONFIG = {
    API_KEYS: {
        hefeng: 'your-hefeng-api-key',     // 和风天气API密钥
        caiyun: 'your-caiyun-api-key',     // 彩云天气API密钥
        opencage: 'your-opencage-api-key'  // OpenCage地理编码API密钥
    }
};
```

### 3. 启动应用

#### 方法一：使用Python（推荐）

```bash
# Python 3
python3 -m http.server 8000

# Python 2
python3 -m SimpleHTTPServer 8000
```

#### 方法二：使用Node.js

```bash
# 安装依赖
npm install

# 启动服务
npm start
# 或
npm run serve
```

#### 方法三：使用其他静态服务器

```bash
# 使用serve
npx serve .

# 使用live-server
npx live-server

# 使用http-server
npx http-server
```

### 4. 访问应用

打开浏览器访问：`http://localhost:8000`

## 🔧 API配置指南

### 和风天气API配置

1. 访问 [和风天气开发者平台](https://dev.qweather.com/)
2. 注册账号并登录
3. 创建应用获取API Key
4. 将API Key配置到 `script.js` 中

**API文档**: [https://dev.qweather.com/docs/api/](https://dev.qweather.com/docs/api/)

**免费额度**: 每日1000次调用

### 彩云天气API配置

1. 访问 [彩云天气API](https://caiyunapp.com/api)
2. 注册账号并获取API Key
3. 将API Key配置到 `script.js` 中

**API文档**: [https://docs.caiyunapp.com/](https://docs.caiyunapp.com/)

**免费额度**: 每日1000次调用

### OpenCage地理编码API配置

1. 访问 [OpenCage Data](https://opencagedata.com/)
2. 注册账号获取API Key
3. 将API Key配置到 `script.js` 中

**API文档**: [https://opencagedata.com/api](https://opencagedata.com/api)

**免费额度**: 每日2500次调用

## 📁 项目结构

```
weather-mcp-app/
├── index.html          # 主页面
├── styles.css          # 样式文件
├── script.js           # 主要逻辑
├── package.json        # 项目配置
└── README.md          # 说明文档
```

## 🏗️ 技术架构

### 前端技术栈

- **HTML5** - 语义化标记
- **CSS3** - 现代样式和动画
- **JavaScript ES6+** - 现代JavaScript特性
- **Fetch API** - HTTP请求
- **CSS Grid & Flexbox** - 响应式布局

### MCP服务架构

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   用户界面      │    │   MCP服务管理器   │    │   天气服务提供商  │
│                 │    │                  │    │                 │
│  - 搜索框       │◄──►│  - 服务选择      │◄──►│  - 和风天气     │
│  - 天气展示     │    │  - 缓存管理      │    │  - 彩云天气     │
│  - 错误处理     │    │  - 重试机制      │    │  - 模拟服务     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### 核心类说明

- **`MCPService`** - MCP服务基类
- **`HeFengMCPService`** - 和风天气服务实现
- **`CaiyunMCPService`** - 彩云天气服务实现
- **`WeatherMCPServiceManager`** - 服务管理器
- **`WeatherApp`** - 主应用类

## 🎨 UI设计特性

### 视觉设计

- **渐变背景** - 动态渐变色彩
- **毛玻璃效果** - 现代化半透明设计
- **卡片式布局** - 清晰的信息层次
- **流畅动画** - 60fps流畅过渡效果

### 响应式设计

- **移动优先** - 优先考虑移动端体验
- **断点设计** - 768px、480px响应式断点
- **弹性布局** - CSS Grid和Flexbox布局
- **触摸友好** - 适合触摸操作的按钮尺寸

### 深色模式

- **系统适配** - 自动检测系统深色模式
- **平滑切换** - 无闪烁的主题切换
- **对比度优化** - 符合WCAG标准的对比度

## 🔧 自定义配置

### 修改默认城市

编辑 `script.js` 中的 `CONFIG.APP.defaultLocation`：

```javascript
APP: {
    defaultLocation: '上海',  // 修改默认城市
    cacheTimeout: 5 * 60 * 1000,  // 缓存时间（毫秒）
    retryAttempts: 3,  // 重试次数
    retryDelay: 1000   // 重试延迟（毫秒）
}
```

### 添加新的天气服务

1. 创建新的服务类继承 `MCPService`
2. 实现 `getWeather` 方法
3. 在 `WeatherMCPServiceManager` 中注册服务

```javascript
class CustomMCPService extends MCPService {
    async getWeather(location) {
        // 实现自定义天气服务逻辑
    }
}

// 在服务管理器中注册
this.services.set('custom', new CustomMCPService(apiKey));
```

### 自定义样式主题

修改 `styles.css` 中的CSS变量：

```css
:root {
    --primary-gradient: linear-gradient(135deg, #your-color1, #your-color2);
    --text-primary: #your-text-color;
    /* 更多自定义变量... */
}
```

## 🐛 故障排除

### 常见问题

1. **API调用失败**
   - 检查API密钥是否正确配置
   - 确认API服务是否可用
   - 查看浏览器控制台错误信息

2. **城市搜索无结果**
   - 尝试使用英文城市名
   - 检查城市名称拼写
   - 确认地理位置服务是否可用

3. **样式显示异常**
   - 清除浏览器缓存
   - 检查CSS文件是否正确加载
   - 确认浏览器支持CSS Grid和Flexbox

4. **移动端显示问题**
   - 检查viewport meta标签
   - 确认响应式断点设置
   - 测试不同屏幕尺寸

### 调试模式

在浏览器控制台中启用调试模式：

```javascript
// 启用详细日志
localStorage.setItem('debug', 'true');

// 查看缓存状态
console.log(app.serviceManager.services);

// 手动调用天气服务
app.serviceManager.getWeather('北京', 'hefeng');
```

## 📊 性能优化

### 缓存策略

- **内存缓存** - 5分钟本地缓存
- **智能更新** - 缓存失效时自动更新
- **缓存清理** - 自动清理过期缓存

### 网络优化

- **请求合并** - 减少重复API调用
- **超时控制** - 防止长时间等待
- **重试机制** - 网络异常时自动重试

### 渲染优化

- **CSS动画** - 使用GPU加速的CSS动画
- **防抖处理** - 输入防抖减少不必要的请求
- **懒加载** - 按需加载非关键资源

## 🤝 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 致谢

- [和风天气](https://dev.qweather.com/) - 提供天气数据API
- [彩云天气](https://caiyunapp.com/) - 提供天气数据API
- [OpenCage Data](https://opencagedata.com/) - 提供地理编码服务
- [MCP协议](https://mcp.aibase.cn/) - Model Context Protocol标准

## 📞 联系方式

- 项目链接: [https://github.com/your-username/weather-mcp-app](https://github.com/your-username/weather-mcp-app)
- 问题反馈: [https://github.com/your-username/weather-mcp-app/issues](https://github.com/your-username/weather-mcp-app/issues)
- MCP服务: [https://mcp.aibase.cn/](https://mcp.aibase.cn/)

---

⭐ 如果这个项目对您有帮助，请给它一个星标！
