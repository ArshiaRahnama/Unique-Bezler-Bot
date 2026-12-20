<div dir="rtl">

<p align="center">
  <img src="assets/banner.png" alt="Unique Bezler" width="100%">
</p>

<p align="center">
  <b>بات دیسکورد اوپن‌سورس که سرور دیسکورد، وب‌سایت و گیت‌هاب شما را به هم وصل می‌کند.</b><br>
  هر push، pull request، ایشو، ستاره، فورک و ریلیز به‌صورت یک embed تمیز طلایی روی مشکی توی چنل شما می‌آید.
</p>

<p align="center">
  <a href="README.md">English</a>
</p>

---

## ◆ چرا Unique Bezler؟

- **یک بات، سه دنیا**: سرور دیسکورد، گیت‌هاب (کاربر و ارگانیزیشن) و وب‌سایت شما.
- **ظاهر حرفه‌ای**: برند طلایی `#E8B923`، نوار زبان‌ها، دکمه‌های لینک و زمان نسبی.
- **راه‌اندازی بدون سرور عمومی**: با polling کار می‌کند و به webhook یا آدرس عمومی نیاز ندارد.
- **حالت لحظه‌ای**: گیرنده‌ی webhook امضادار داخل خود بات است.
- **بدون دیتابیس**: فقط یک فایل JSON کوچک که چنل شما را یادش می‌ماند.

<p align="center">
  <img src="docs/screenshots/activity-feed.png" alt="لاگ زنده فعالیت" width="640">
</p>

## ◆ امکانات

- **لاگ زنده‌ی فعالیت**: push (با لیست کامیت‌ها)، pull request (باز، merge، بسته)، ایشو، کامنت، ستاره، فورک، ریلیز، ریپو/برنچ/تگ جدید، حذف‌ها و شکست Workflow.
- **کارت ریپو**: آمار، لایسنس، نوار زبان‌ها، تاپیک‌ها و دکمه‌های لینک (با autocomplete).
- **کارت پروفایل**: مجموع ستاره و فورک، فالوور و زبان‌های اصلی.
- **مانیتور وب‌سایت**: وضعیت، سرعت پاسخ، HTTPS و پیش‌نمایش `og:image`.
- **امن**: webhook با HMAC تأیید می‌شود و منشن‌ها در همه‌ی پیام‌ها غیرفعال است.

## ◆ نصب سریع

**۱. ساخت بات**

1. برو به [Discord Developer Portal](https://discord.com/developers/applications) و **New Application** بزن.
2. از منوی **Bot** گزینه‌ی **Reset Token** را بزن و توکن را کپی کن. *(این توکن بات است، نه Client Secret.)*
3. **Application ID** را از بخش General Information کپی کن.
4. فایل `assets/logo-avatar.png` را به‌عنوان آواتار بات آپلود کن.

**۲. اجرا**

```bash
git clone https://github.com/ArshiaRahnama/Unique-Bezler-Bot.git
cd Unique-Bezler-Bot
npm install
copy .env.example .env
```

فایل `.env` را باز کن و حداقل `DISCORD_TOKEN` و `DISCORD_CLIENT_ID` را پر کن. بعد:

```bash
npm run invite    # لینک دعوت بات را چاپ می‌کند
npm run deploy    # ثبت دستورهای اسلش
npm start
```

**۳. روشن کردن لاگ** (توی سرور دیسکورد):

```
/setup feed #github-log
/setup test
```

## ◆ لاگ زنده‌ی GitHub

دو حالت دارد و می‌توانند همزمان کار کنند (پیام تکراری ارسال نمی‌شود):

1. **Polling (پیش‌فرض، بدون تنظیم):** بات هر `POLL_MINUTES` دقیقه (پیش‌فرض ۵) GitHub را چک می‌کند. فقط فعالیت public. برای جلوگیری از محدودیت API یک `GITHUB_TOKEN` بدون هیچ scope بگذار.
2. **Webhook (لحظه‌ای):** `GITHUB_WEBHOOK_SECRET` را تنظیم کن، `PORT` را از اینترنت در دسترس کن (VPS یا تونل)، و توی GitHub در **Settings ← Webhooks ← Add webhook** این‌ها را بگذار:
   - Payload URL: `https://HOST-SHOMA/github`
   - Content type: `application/json`
   - Secret: همان `GITHUB_WEBHOOK_SECRET`
   - رویدادها: Pushes، Pull requests، Issues، Issue comments، Stars، Forks، Releases، ساخت/حذف برنچ و تگ، Repositories و Workflow runs

Webhook ارگانیزیشن همه‌ی ریپوها (حتی آینده) را پوشش می‌دهد. برای ریپوهای شخصی GitHub webhook سطح اکانت ندارد، پس از polling استفاده کن یا برای هر ریپو جدا webhook بساز.

## ◆ دستورها

| دستور | کار |
|---|---|
| `/github profile` | کارت پروفایل با آمار زنده |
| `/github repos` | لیست صفحه‌بندی‌شده‌ی همه‌ی ریپوها |
| `/github repo` | کارت کامل یک ریپو |
| `/github latest` | آخرین ریلیزها |
| `/site` | وضعیت، سرعت و پیش‌نمایش وب‌سایت |
| `/setup feed` | شروع لاگ زنده در یک چنل |
| `/setup test` | پیش‌نمایش لاگ‌ها (فقط خودت می‌بینی) |
| `/setup status` · `/setup off` | نمایش یا توقف فید |
| `/about` · `/help` | اطلاعات بات و راهنما |

## ◆ تنظیمات

تنظیمات از طریق فایل `.env` انجام می‌شود. مهم‌ترین‌ها: `DISCORD_TOKEN`، `DISCORD_CLIENT_ID`، `GITHUB_USER`، `GITHUB_ORG`، `SITE_URL`، `BRAND_NAME`، `GITHUB_TOKEN`، `POLL_MINUTES`، `GITHUB_WEBHOOK_SECRET` و `PORT`. جدول کامل در [README انگلیسی](README.md#-configuration) است.

اگر Discord روی اینترنت شما فیلتر است، VPN را روی حالت **TUN / سراسری** بگذار، یا پراکسی **HTTP** محلی VPN را بده:

```
PROXY_URL=http://127.0.0.1:10809
```

فقط ترافیک Discord از پراکسی رد می‌شود.

## ◆ مشارکت و لایسنس

Pull request خوش‌آمد است؛ [CONTRIBUTING.md](CONTRIBUTING.md) را ببین. لایسنس پروژه [AGPL-3.0](LICENSE) است.

<p align="center">
  ساخته‌شده توسط <a href="https://arshiahub.ir">عرشیا رهنما</a> · <a href="https://github.com/UniqueProject-X">UniqueProject-X</a>
</p>

</div>
