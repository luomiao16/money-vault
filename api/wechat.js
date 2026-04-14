const { createClient } = require('@supabase/supabase-js');
const xml2js = require('xml2js');

const SUPABASE_URL = 'https://xvetnxuejsxtzmnfvsay.supabase.co';
const SUPABASE_KEY = '你的_ANON_KEY'; // 这里填入你 index.html 里的那个 Key
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

module.exports = async (req, res) => {
    // 1. 微信接口验证 (首次绑定时用)
    if (req.method === 'GET') {
        return res.send(req.query.echostr);
    }

    // 2. 处理微信消息
    if (req.method === 'POST') {
        const parser = new xml2js.Parser({ explicitArray: false });
        const xml = await new Promise((resolve) => {
            let data = '';
            req.on('data', chunk => data += chunk);
            req.on('end', () => resolve(data));
        });

        const result = await parser.parseStringPromise(xml);
        const content = result.xml.Content.trim(); // 获取你发的消息内容

        // 简单的解析逻辑：支持 "平台 金额" 格式，如 "支付宝 100"
        const match = content.match(/^(\S+)\s+(-?\d+\.?\d*)$/);
        
        if (match) {
            const platform = match[1];
            const amount = parseFloat(match[2]);

            const { error } = await supabase
                .from('savings')
                .insert([{ platform, amount }]);

            const reply = error ? `❌ 保存失败: ${error.message}` : `✅ 已存入 ${platform}: ¥${amount}`;
            return res.send(formatXml(result.xml.ToUserName, result.xml.FromUserName, reply));
        } else {
            return res.send(formatXml(result.xml.ToUserName, result.xml.FromUserName, '💡 请按格式发送：平台 金额\n例如：支付宝 100'));
        }
    }
};

function formatXml(from, to, content) {
    return `<xml>
        <ToUserName><![CDATA[${to}]]></ToUserName>
        <FromUserName><![CDATA[${from}]]></FromUserName>
        <CreateTime>${Math.floor(Date.now() / 1000)}</CreateTime>
        <MsgType><![CDATA[text]]></MsgType>
        <Content><![CDATA[${content}]]></Content>
    </xml>`;
}