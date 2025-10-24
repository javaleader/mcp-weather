/**
 * 天气查询应用 - 主脚本文件
 * 支持多种MCP天气服务提供商
 */

// 配置常量
const CONFIG = {
    // API配置 - 请替换为您的真实API密钥
    API_KEYS: {
        hefeng: 'your-hefeng-api-key', // 和风天气API密钥
        caiyun: 'your-caiyun-api-key', // 彩云天气API密钥
        opencage: 'your-opencage-api-key' // OpenCage地理编码API密钥
    },
    
    // 服务端点配置
    ENDPOINTS: {
        hefeng: {
            baseUrl: 'https://devapi.qweather.com/v7',
            current: '/weather/now',
            forecast: '/weather/3d',
            location: '/city/lookup'
        },
        caiyun: {
            baseUrl: 'https://api.caiyunapp.com/v2.6',
            weather: '/weather'
        },
        opencage: {
            baseUrl: 'https://api.opencagedata.com/geocode/v1/json'
        }
    },
    
    // 应用配置
    APP: {
        defaultLocation: '北京',
        cacheTimeout: 5 * 60 * 1000, // 5分钟缓存
        retryAttempts: 3,
        retryDelay: 1000
    }
};

/**
 * MCP服务基类
 */
class MCPService {
    constructor(name, config) {
        this.name = name;
        this.config = config;
        this.cache = new Map();
    }

    /**
     * 获取缓存键
     */
    getCacheKey(location) {
        return `${this.name}_${location.toLowerCase()}`;
    }

    /**
     * 检查缓存是否有效
     */
    isCacheValid(cacheData) {
        if (!cacheData) return false;
        const now = Date.now();
        return (now - cacheData.timestamp) < CONFIG.APP.cacheTimeout;
    }

    /**
     * 从缓存获取数据
     */
    getFromCache(location) {
        const cacheKey = this.getCacheKey(location);
        const cacheData = this.cache.get(cacheKey);
        
        if (this.isCacheValid(cacheData)) {
            console.log(`从缓存获取 ${this.name} 数据:`, location);
            return cacheData.data;
        }
        
        return null;
    }

    /**
     * 保存到缓存
     */
    saveToCache(location, data) {
        const cacheKey = this.getCacheKey(location);
        this.cache.set(cacheKey, {
            data: data,
            timestamp: Date.now()
        });
    }

    /**
     * 重试机制
     */
    async retry(fn, attempts = CONFIG.APP.retryAttempts) {
        for (let i = 0; i < attempts; i++) {
            try {
                return await fn();
            } catch (error) {
                if (i === attempts - 1) throw error;
                console.warn(`${this.name} 服务重试 ${i + 1}/${attempts}:`, error.message);
                await new Promise(resolve => setTimeout(resolve, CONFIG.APP.retryDelay * (i + 1)));
            }
        }
    }

    /**
     * 抽象方法 - 子类必须实现
     */
    async getWeather(location) {
        throw new Error('getWeather method must be implemented by subclass');
    }
}

/**
 * 和风天气MCP服务
 */
class HeFengMCPService extends MCPService {
    constructor(apiKey) {
        super('hefeng', CONFIG.ENDPOINTS.hefeng);
        this.apiKey = apiKey;
    }

    async getWeather(location) {
        // 检查缓存
        const cachedData = this.getFromCache(location);
        if (cachedData) return cachedData;

        return await this.retry(async () => {
            // 获取位置信息
            const locationData = await this.getLocation(location);
            if (!locationData.location || locationData.location.length === 0) {
                throw new Error(`未找到城市: ${location}`);
            }

            const locationId = locationData.location[0].id;
            const response = await fetch(
                `${this.config.baseUrl}${this.config.current}?location=${locationId}&key=${this.apiKey}`
            );

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (data.code !== '200') {
                throw new Error(data.message || '获取天气数据失败');
            }

            const weatherData = this.formatWeatherData(data, location);
            this.saveToCache(location, weatherData);
            return weatherData;
        });
    }

    async getLocation(location) {
        const response = await fetch(
            `${this.config.baseUrl}${this.config.location}?location=${encodeURIComponent(location)}&key=${this.apiKey}`
        );
        
        if (!response.ok) {
            throw new Error(`位置查询失败: ${response.status}`);
        }
        
        return await response.json();
    }

    formatWeatherData(data, location) {
        const now = data.now;
        return {
            location: data.location.name,
            temperature: parseInt(now.temp),
            description: now.text,
            feelsLike: parseInt(now.feelsLike),
            humidity: parseInt(now.humidity),
            windSpeed: parseFloat(now.windSpeed),
            windDir: now.windDir,
            pressure: parseInt(now.pressure),
            visibility: parseInt(now.vis),
            updateTime: new Date(now.obsTime).toLocaleString('zh-CN'),
            service: '和风天气'
        };
    }
}

/**
 * 彩云天气MCP服务
 */
class CaiyunMCPService extends MCPService {
    constructor(apiKey) {
        super('caiyun', CONFIG.ENDPOINTS.caiyun);
        this.apiKey = apiKey;
    }

    async getWeather(location) {
        // 检查缓存
        const cachedData = this.getFromCache(location);
        if (cachedData) return cachedData;

        return await this.retry(async () => {
            // 获取经纬度坐标
            const coordinates = await this.getCoordinates(location);
            if (!coordinates) {
                throw new Error(`未找到城市坐标: ${location}`);
            }

            const { longitude, latitude } = coordinates;
            const response = await fetch(
                `${this.config.baseUrl}/${this.apiKey}/${longitude},${latitude}${this.config.weather}`
            );

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (data.status !== 'ok') {
                throw new Error('获取天气数据失败');
            }

            const weatherData = this.formatWeatherData(data, location);
            this.saveToCache(location, weatherData);
            return weatherData;
        });
    }

    async getCoordinates(location) {
        // 使用OpenCage地理编码服务获取坐标
        const response = await fetch(
            `${CONFIG.ENDPOINTS.opencage.baseUrl}?q=${encodeURIComponent(location)}&key=${CONFIG.API_KEYS.opencage}&language=zh&limit=1`
        );
        
        if (!response.ok) {
            throw new Error(`地理编码失败: ${response.status}`);
        }
        
        const data = await response.json();
        if (data.results && data.results.length > 0) {
            const result = data.results[0];
            return {
                longitude: result.geometry.lng,
                latitude: result.geometry.lat
            };
        }
        return null;
    }

    formatWeatherData(data, location) {
        const realtime = data.result.realtime;
        return {
            location: location,
            temperature: Math.round(realtime.temperature),
            description: this.getWeatherDescription(realtime.skycon),
            feelsLike: Math.round(realtime.apparent_temperature),
            humidity: Math.round(realtime.humidity * 100),
            windSpeed: realtime.wind.speed,
            windDir: this.getWindDirection(realtime.wind.direction),
            pressure: Math.round(realtime.pressure),
            visibility: realtime.visibility,
            updateTime: new Date().toLocaleString('zh-CN'),
            service: '彩云天气'
        };
    }

    getWeatherDescription(skycon) {
        const skyconMap = {
            'CLEAR_DAY': '晴朗',
            'CLEAR_NIGHT': '晴朗',
            'PARTLY_CLOUDY_DAY': '多云',
            'PARTLY_CLOUDY_NIGHT': '多云',
            'CLOUDY': '阴天',
            'LIGHT_HAZE': '轻度雾霾',
            'MODERATE_HAZE': '中度雾霾',
            'HEAVY_HAZE': '重度雾霾',
            'LIGHT_RAIN': '小雨',
            'MODERATE_RAIN': '中雨',
            'HEAVY_RAIN': '大雨',
            'STORM_RAIN': '暴雨',
            'LIGHT_SNOW': '小雪',
            'MODERATE_SNOW': '中雪',
            'HEAVY_SNOW': '大雪',
            'STORM_SNOW': '暴雪'
        };
        return skyconMap[skycon] || '未知';
    }

    getWindDirection(angle) {
        const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
        const index = Math.round(angle / 45) % 8;
        return directions[index];
    }
}

/**
 * MCP服务管理器
 */
class WeatherMCPServiceManager {
    constructor() {
        this.services = new Map();
        this.defaultService = 'hefeng';
        this.initializeServices();
    }

    initializeServices() {
        // 初始化和风天气服务
        if (CONFIG.API_KEYS.hefeng && CONFIG.API_KEYS.hefeng !== 'your-hefeng-api-key') {
            this.services.set('hefeng', new HeFengMCPService(CONFIG.API_KEYS.hefeng));
        }

        // 初始化彩云天气服务
        if (CONFIG.API_KEYS.caiyun && CONFIG.API_KEYS.caiyun !== 'your-caiyun-api-key') {
            this.services.set('caiyun', new CaiyunMCPService(CONFIG.API_KEYS.caiyun));
        }

        // 如果没有配置任何服务，使用模拟服务
        if (this.services.size === 0) {
            this.services.set('mock', new MockMCPService());
            this.defaultService = 'mock';
        }
    }

    async getWeather(location, serviceName = null) {
        const service = serviceName ? this.services.get(serviceName) : this.services.get(this.defaultService);
        
        if (!service) {
            throw new Error(`天气服务不可用: ${serviceName || this.defaultService}`);
        }

        try {
            return await service.getWeather(location);
        } catch (error) {
            // 如果指定服务失败，尝试其他可用服务
            if (serviceName) {
                console.warn(`服务 ${serviceName} 失败，尝试其他服务:`, error.message);
                for (const [name, svc] of this.services) {
                    if (name !== serviceName) {
                        try {
                            return await svc.getWeather(location);
                        } catch (e) {
                            console.warn(`服务 ${name} 也失败:`, e.message);
                        }
                    }
                }
            }
            throw error;
        }
    }

    getAvailableServices() {
        return Array.from(this.services.keys());
    }

    getServiceName(serviceName) {
        const serviceNames = {
            'hefeng': '和风天气',
            'caiyun': '彩云天气',
            'mock': '模拟服务'
        };
        return serviceNames[serviceName] || serviceName;
    }
}

/**
 * 模拟MCP服务（用于演示）
 */
class MockMCPService extends MCPService {
    constructor() {
        super('mock', {});
    }

    async getWeather(location) {
        // 模拟网络延迟
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

        const weatherData = {
            location: location,
            temperature: Math.floor(Math.random() * 15) + 15,
            description: this.getRandomDescription(),
            feelsLike: Math.floor(Math.random() * 15) + 15,
            humidity: Math.floor(Math.random() * 40) + 40,
            windSpeed: (Math.random() * 10 + 2).toFixed(1),
            windDir: this.getRandomWindDirection(),
            pressure: Math.floor(Math.random() * 20) + 1000,
            visibility: Math.floor(Math.random() * 10) + 5,
            updateTime: new Date().toLocaleString('zh-CN'),
            service: '模拟服务'
        };

        this.saveToCache(location, weatherData);
        return weatherData;
    }

    getRandomDescription() {
        const descriptions = [
            '晴朗', '多云', '阴天', '小雨', '中雨', '大雨', 
            '雷阵雨', '雾', '霾', '晴转多云', '多云转晴'
        ];
        return descriptions[Math.floor(Math.random() * descriptions.length)];
    }

    getRandomWindDirection() {
        const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
        return directions[Math.floor(Math.random() * directions.length)];
    }
}

/**
 * 主应用类
 */
class WeatherApp {
    constructor() {
        this.serviceManager = new WeatherMCPServiceManager();
        this.currentLocation = CONFIG.APP.defaultLocation;
        this.isLoading = false;
        
        this.initializeElements();
        this.bindEvents();
        this.initializeApp();
    }

    initializeElements() {
        // 获取DOM元素
        this.elements = {
            locationInput: document.getElementById('locationInput'),
            searchBtn: document.getElementById('searchBtn'),
            serviceSelect: document.getElementById('serviceSelect'),
            loading: document.getElementById('loading'),
            weatherCard: document.getElementById('weatherCard'),
            errorCard: document.getElementById('errorCard'),
            retryBtn: document.getElementById('retryBtn'),
            searchSuggestions: document.getElementById('searchSuggestions')
        };

        // 天气数据元素
        this.weatherElements = {
            locationName: document.getElementById('locationName'),
            locationTime: document.getElementById('locationTime'),
            weatherIconLarge: document.getElementById('weatherIconLarge'),
            temperature: document.getElementById('temperature'),
            weatherDescription: document.getElementById('weatherDescription'),
            feelsLike: document.getElementById('feelsLike'),
            humidity: document.getElementById('humidity'),
            windSpeed: document.getElementById('windSpeed'),
            windDir: document.getElementById('windDir'),
            pressure: document.getElementById('pressure'),
            visibility: document.getElementById('visibility'),
            serviceName: document.getElementById('serviceName'),
            updateTime: document.getElementById('updateTime')
        };

        // 错误元素
        this.errorElements = {
            errorMessage: document.getElementById('errorMessage')
        };
    }

    bindEvents() {
        // 搜索按钮点击事件
        this.elements.searchBtn.addEventListener('click', () => this.searchWeather());
        
        // 回车键搜索
        this.elements.locationInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchWeather();
            }
        });

        // 输入框变化事件
        this.elements.locationInput.addEventListener('input', (e) => {
            this.handleInputChange(e.target.value);
        });

        // 服务选择变化事件
        this.elements.serviceSelect.addEventListener('change', (e) => {
            this.currentService = e.target.value;
        });

        // 重试按钮事件
        this.elements.retryBtn.addEventListener('click', () => {
            this.searchWeather();
        });

        // 点击外部关闭建议
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-input-wrapper')) {
                this.hideSuggestions();
            }
        });
    }

    async initializeApp() {
        // 初始化服务选择器
        this.populateServiceSelector();
        
        // 默认查询天气
        await this.searchWeather();
    }

    populateServiceSelector() {
        const services = this.serviceManager.getAvailableServices();
        const serviceSelect = this.elements.serviceSelect;
        
        // 清空现有选项
        serviceSelect.innerHTML = '';
        
        // 添加服务选项
        services.forEach(service => {
            const option = document.createElement('option');
            option.value = service;
            option.textContent = this.serviceManager.getServiceName(service);
            serviceSelect.appendChild(option);
        });

        // 添加自动选择选项
        if (services.length > 1) {
            const autoOption = document.createElement('option');
            autoOption.value = 'auto';
            autoOption.textContent = '自动选择';
            serviceSelect.appendChild(autoOption);
        }
    }

    handleInputChange(value) {
        if (value.length > 0) {
            this.showSuggestions(value);
        } else {
            this.hideSuggestions();
        }
    }

    showSuggestions(query) {
        // 简单的城市建议（实际应用中可以从API获取）
        const suggestions = [
            '北京', '上海', '广州', '深圳', '杭州', '南京', '武汉', '成都',
            '西安', '重庆', '天津', '苏州', '长沙', '郑州', '青岛', '沈阳',
            '大连', '厦门', '福州', '济南', '哈尔滨', '长春', '石家庄', '太原'
        ].filter(city => city.includes(query));

        const suggestionsContainer = this.elements.searchSuggestions;
        suggestionsContainer.innerHTML = '';

        if (suggestions.length > 0) {
            suggestions.forEach(city => {
                const item = document.createElement('div');
                item.className = 'suggestion-item';
                item.textContent = city;
                item.addEventListener('click', () => {
                    this.elements.locationInput.value = city;
                    this.hideSuggestions();
                    this.searchWeather();
                });
                suggestionsContainer.appendChild(item);
            });
            suggestionsContainer.classList.add('show');
        } else {
            this.hideSuggestions();
        }
    }

    hideSuggestions() {
        this.elements.searchSuggestions.classList.remove('show');
    }

    async searchWeather() {
        const location = this.elements.locationInput.value.trim();
        if (!location) {
            this.showError('请输入城市名称');
            return;
        }

        if (this.isLoading) return;

        this.currentLocation = location;
        this.showLoading();
        this.hideError();
        this.hideWeatherCard();

        try {
            const serviceName = this.elements.serviceSelect.value === 'auto' ? null : this.elements.serviceSelect.value;
            const weatherData = await this.serviceManager.getWeather(location, serviceName);
            this.displayWeather(weatherData);
        } catch (error) {
            console.error('查询天气失败:', error);
            this.showError(`获取天气信息失败: ${error.message}`);
        }
    }

    displayWeather(data) {
        // 更新天气信息
        this.weatherElements.locationName.textContent = data.location;
        this.weatherElements.locationTime.textContent = data.updateTime;
        this.weatherElements.temperature.textContent = data.temperature;
        this.weatherElements.weatherDescription.textContent = data.description;
        this.weatherElements.feelsLike.textContent = `${data.feelsLike}°C`;
        this.weatherElements.humidity.textContent = `${data.humidity}%`;
        this.weatherElements.windSpeed.textContent = `${data.windSpeed} m/s`;
        this.weatherElements.windDir.textContent = data.windDir;
        this.weatherElements.pressure.textContent = `${data.pressure} hPa`;
        this.weatherElements.visibility.textContent = `${data.visibility} km`;
        this.weatherElements.serviceName.textContent = data.service;
        this.weatherElements.updateTime.textContent = data.updateTime;

        // 更新天气图标
        this.updateWeatherIcon(data.description);

        this.hideLoading();
        this.showWeatherCard();
    }

    updateWeatherIcon(description) {
        const iconMap = {
            '晴朗': '☀️',
            '多云': '⛅',
            '阴天': '☁️',
            '小雨': '🌦️',
            '中雨': '🌧️',
            '大雨': '⛈️',
            '雷阵雨': '⛈️',
            '雾': '🌫️',
            '霾': '😷',
            '晴转多云': '⛅',
            '多云转晴': '⛅',
            '小雪': '🌨️',
            '中雪': '❄️',
            '大雪': '❄️',
            '暴雪': '❄️'
        };

        const icon = iconMap[description] || '🌤️';
        this.weatherElements.weatherIconLarge.textContent = icon;
    }

    showLoading() {
        this.isLoading = true;
        this.elements.loading.classList.add('show');
        this.elements.searchBtn.disabled = true;
        this.elements.searchBtn.querySelector('.btn-text').textContent = '查询中...';
    }

    hideLoading() {
        this.isLoading = false;
        this.elements.loading.classList.remove('show');
        this.elements.searchBtn.disabled = false;
        this.elements.searchBtn.querySelector('.btn-text').textContent = '查询天气';
    }

    showWeatherCard() {
        this.elements.weatherCard.classList.add('show');
    }

    hideWeatherCard() {
        this.elements.weatherCard.classList.remove('show');
    }

    showError(message) {
        this.errorElements.errorMessage.textContent = message;
        this.elements.errorCard.classList.add('show');
        this.hideLoading();
    }

    hideError() {
        this.elements.errorCard.classList.remove('show');
    }
}

// 工具函数
const Utils = {
    // 格式化温度
    formatTemperature(temp) {
        return Math.round(temp);
    },

    // 格式化风速
    formatWindSpeed(speed) {
        return parseFloat(speed).toFixed(1);
    },

    // 格式化气压
    formatPressure(pressure) {
        return Math.round(pressure);
    },

    // 格式化能见度
    formatVisibility(visibility) {
        return Math.round(visibility);
    },

    // 获取天气建议
    getWeatherAdvice(weatherData) {
        const advice = [];
        
        if (weatherData.temperature < 5) {
            advice.push('天气较冷，请注意保暖');
        } else if (weatherData.temperature > 30) {
            advice.push('天气炎热，注意防暑降温');
        }

        if (weatherData.humidity > 80) {
            advice.push('湿度较高，注意防潮');
        }

        if (weatherData.windSpeed > 10) {
            advice.push('风力较大，注意安全');
        }

        if (weatherData.description.includes('雨')) {
            advice.push('有降雨，请携带雨具');
        }

        if (weatherData.description.includes('雾') || weatherData.description.includes('霾')) {
            advice.push('能见度较低，注意交通安全');
        }

        return advice;
    }
};

// 应用初始化
document.addEventListener('DOMContentLoaded', () => {
    try {
        new WeatherApp();
        console.log('天气查询应用初始化成功');
    } catch (error) {
        console.error('应用初始化失败:', error);
        // 显示错误信息给用户
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-align: center; padding: 20px;">
                <div>
                    <h1>应用初始化失败</h1>
                    <p>请检查控制台错误信息或刷新页面重试</p>
                    <button onclick="location.reload()" style="padding: 10px 20px; margin-top: 20px; background: white; color: #667eea; border: none; border-radius: 5px; cursor: pointer;">刷新页面</button>
                </div>
            </div>
        `;
    }
});

// 导出类和配置（用于模块化使用）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        WeatherApp,
        WeatherMCPServiceManager,
        HeFengMCPService,
        CaiyunMCPService,
        MockMCPService,
        CONFIG,
        Utils
    };
}
